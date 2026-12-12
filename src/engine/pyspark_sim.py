# Simulador de PySpark para os exercícios do Códice (roda no Pyodide, no navegador).
# Implementa um subconjunto da API de DataFrame com a mesma sintaxe e semântica de
# nulos do Spark: o código escrito aqui roda igual no Databricks. Não há SQL
# (spark.sql) nem leitura de arquivos: os dados vêm de spark.createDataFrame.
import datetime as _dt
import decimal as _dec
import functools as _ft
import re as _re
import sys as _sys
import types as _types
import builtins as _b


class AnalysisException(Exception):
    pass


# ----------------------------------------------------------------- valores

def _parse_temporal(v, kind):
    if v is None:
        return None
    if kind == "date":
        if isinstance(v, _dt.datetime):
            return v.date()
        if isinstance(v, _dt.date):
            return v
        try:
            return _dt.date.fromisoformat(str(v).strip()[:10])
        except ValueError:
            return None
    if isinstance(v, _dt.datetime):
        return v
    if isinstance(v, _dt.date):
        return _dt.datetime(v.year, v.month, v.day)
    try:
        return _dt.datetime.fromisoformat(str(v).strip().replace("T", " "))
    except ValueError:
        return None


def _coerce_pair(a, b):
    # Como no Spark: comparar data com texto converte o texto em data.
    if isinstance(a, _dt.datetime) and isinstance(b, str):
        return a, _parse_temporal(b, "timestamp")
    if isinstance(b, _dt.datetime) and isinstance(a, str):
        return _parse_temporal(a, "timestamp"), b
    if isinstance(a, _dt.date) and not isinstance(a, _dt.datetime) and isinstance(b, str):
        return a, _parse_temporal(b, "date")
    if isinstance(b, _dt.date) and not isinstance(b, _dt.datetime) and isinstance(a, str):
        return _parse_temporal(a, "date"), b
    return a, b


def _round_half_up(v, scale):
    if v is None:
        return None
    q = _dec.Decimal(1).scaleb(-scale)
    r = _dec.Decimal(str(v)).quantize(q, rounding=_dec.ROUND_HALF_UP)
    if isinstance(v, int) and scale >= 0:
        return v
    return float(r) if not isinstance(v, _dec.Decimal) else r


def _cast(v, t):
    if v is None:
        return None
    t = t.lower().strip()
    try:
        if t in ("int", "integer", "bigint", "long", "smallint", "tinyint"):
            if isinstance(v, bool):
                return int(v)
            if isinstance(v, str):
                v = v.strip()
                return int(_dec.Decimal(v)) if v else None
            return int(v)
        if t in ("double", "float", "real"):
            return float(v.strip()) if isinstance(v, str) else float(v)
        if t.startswith("decimal"):
            m = _re.match(r"decimal\((\d+)\s*,\s*(\d+)\)", t)
            scale = int(m.group(2)) if m else 0
            return _dec.Decimal(str(v).strip()).quantize(_dec.Decimal(1).scaleb(-scale), rounding=_dec.ROUND_HALF_UP)
        if t in ("string", "varchar"):
            if isinstance(v, bool):
                return "true" if v else "false"
            if isinstance(v, (_dt.date, _dt.datetime)):
                return v.isoformat(sep=" ") if isinstance(v, _dt.datetime) else v.isoformat()
            return str(v)
        if t == "date":
            return _parse_temporal(v, "date")
        if t == "timestamp":
            return _parse_temporal(v, "timestamp")
        if t in ("boolean", "bool"):
            if isinstance(v, str):
                return {"true": True, "false": False}.get(v.strip().lower())
            return bool(v)
    except (ValueError, ArithmeticError, TypeError):
        return None
    raise AnalysisException(f"tipo '{t}' não suportado no simulador")


def _fmt(v):
    if v is None:
        return "NULL"
    if isinstance(v, bool):
        return "true" if v else "false"
    if isinstance(v, _dt.datetime):
        return v.isoformat(sep=" ")
    if isinstance(v, _dt.date):
        return v.isoformat()
    return str(v)


# ----------------------------------------------------------------- linhas

class Row(tuple):
    def __new__(cls, *args, **kwargs):
        if kwargs:
            row = tuple.__new__(cls, kwargs.values())
            row.__fields__ = list(kwargs.keys())
            return row
        row = tuple.__new__(cls, args)
        row.__fields__ = None
        return row

    @classmethod
    def _make(cls, names, values):
        row = tuple.__new__(cls, values)
        row.__fields__ = list(names)
        return row

    def asDict(self, recursive=False):
        return dict(zip(self.__fields__ or [], self))

    def __getattr__(self, name):
        fields = self.__dict__.get("__fields__") or []
        if name in fields:
            return tuple.__getitem__(self, fields.index(name))
        raise AttributeError(f"A linha não tem a coluna '{name}'. Colunas: {', '.join(fields)}")

    def __getitem__(self, k):
        if isinstance(k, str):
            fields = self.__fields__ or []
            if k not in fields:
                raise ValueError(k)
            return tuple.__getitem__(self, fields.index(k))
        return tuple.__getitem__(self, k)

    def __repr__(self):
        if self.__fields__:
            return "Row(" + ", ".join(f"{n}={v!r}" for n, v in zip(self.__fields__, self)) + ")"
        return "<Row(" + ", ".join(repr(v) for v in self) + ")>"


# ----------------------------------------------------------------- contexto

class _RowCtx:
    def __init__(self, cols, origins, values):
        self.cols, self.origins, self.values = cols, origins, values

    def get(self, name, origin=None):
        idx = [i for i, c in enumerate(self.cols) if c == name]
        if origin is not None:
            idx = [i for i in idx if self.origins[i] == origin] or idx
        if not idx:
            raise AnalysisException(f"A coluna '{name}' não existe. Colunas disponíveis: {', '.join(self.cols)}")
        if len(idx) > 1:
            raise AnalysisException(f"A coluna '{name}' é ambígua (existe nos dois lados do join). Use df['{name}'] do DataFrame certo ou renomeie antes.")
        return self.values[idx[0]]


class _GroupCtx:
    def __init__(self, key_cols, key_values, rows):
        self.key_cols, self.key_values, self.rows = key_cols, key_values, rows

    def get(self, name, origin=None):
        if name in self.key_cols:
            return self.key_values[self.key_cols.index(name)]
        raise AnalysisException(f"A coluna '{name}' não está no groupBy nem dentro de uma agregação (sum, count, max...).")


# ----------------------------------------------------------------- colunas

def _to_col(v):
    if isinstance(v, Column):
        return v
    if isinstance(v, str):
        return col(v)
    return lit(v)


def _operand(v):
    # Em operadores (==, >, +, &...) o PySpark trata texto como valor, não como nome de coluna.
    return v if isinstance(v, Column) else lit(v)


class Column:
    def __init__(self, fn, name, is_agg=False, window=None, sort=None, ref=None):
        self._fn = fn
        self._name = name
        self._is_agg = is_agg
        self._window = window  # (kind, args) para funções de janela
        self._sort = sort  # (desc, nulls_first)
        self._ref = ref  # (nome, origem) para referências simples

    __hash__ = None

    def _eval(self, ctx):
        if self._window is not None:
            raise AnalysisException("Funções de janela (row_number, rank, lag...) só podem ser usadas direto em withColumn ou select, com .over(janela).")
        return self._fn(ctx)

    def __repr__(self):
        return f"Column<'{self._name}'>"

    def __bool__(self):
        raise ValueError("Não dá para usar uma coluna como bool do Python: use & em vez de and, | em vez de or e ~ em vez de not, com parênteses em cada condição.")

    # nomes
    def alias(self, name):
        c = Column(self._fn, name, self._is_agg, self._window, self._sort)
        return c

    name = alias

    # operadores
    def _bin(self, other, op, sym):
        o = _operand(other)

        def f(ctx):
            a = self._eval(ctx)
            if a is None:
                return None
            b = o._eval(ctx)
            if b is None:
                return None
            a, b = _coerce_pair(a, b)
            if a is None or b is None:
                return None
            return op(a, b)

        return Column(f, f"({self._name} {sym} {o._name})", self._is_agg or o._is_agg)

    def _rbin(self, other, op, sym):
        return _operand(other)._bin(self, op, sym)

    def __add__(self, o):
        return self._bin(o, lambda a, b: a + b, "+")

    def __radd__(self, o):
        return self._rbin(o, lambda a, b: a + b, "+")

    def __sub__(self, o):
        return self._bin(o, lambda a, b: a - b, "-")

    def __rsub__(self, o):
        return self._rbin(o, lambda a, b: a - b, "-")

    def __mul__(self, o):
        return self._bin(o, lambda a, b: a * b, "*")

    def __rmul__(self, o):
        return self._rbin(o, lambda a, b: a * b, "*")

    def __truediv__(self, o):
        return self._bin(o, lambda a, b: None if b == 0 else float(a) / float(b), "/")

    def __rtruediv__(self, o):
        return self._rbin(o, lambda a, b: None if b == 0 else float(a) / float(b), "/")

    def __mod__(self, o):
        return self._bin(o, lambda a, b: None if b == 0 else a % b, "%")

    def __neg__(self):
        return Column(lambda ctx: None if (v := self._eval(ctx)) is None else -v, f"(- {self._name})", self._is_agg)

    def __eq__(self, o):
        return self._bin(o, lambda a, b: a == b, "=")

    def __ne__(self, o):
        return self._bin(o, lambda a, b: a != b, "!=")

    def __lt__(self, o):
        return self._bin(o, lambda a, b: a < b, "<")

    def __le__(self, o):
        return self._bin(o, lambda a, b: a <= b, "<=")

    def __gt__(self, o):
        return self._bin(o, lambda a, b: a > b, ">")

    def __ge__(self, o):
        return self._bin(o, lambda a, b: a >= b, ">=")

    def eqNullSafe(self, o):
        o = _operand(o)
        return Column(lambda ctx: self._eval(ctx) == o._eval(ctx), f"({self._name} <=> {o._name})", self._is_agg or o._is_agg)

    def __and__(self, o):
        o = _operand(o)

        def f(ctx):
            a, b = self._eval(ctx), o._eval(ctx)
            if a is False or b is False:
                return False
            if a is None or b is None:
                return None
            return True

        return Column(f, f"({self._name} AND {o._name})", self._is_agg or o._is_agg)

    def __or__(self, o):
        o = _operand(o)

        def f(ctx):
            a, b = self._eval(ctx), o._eval(ctx)
            if a is True or b is True:
                return True
            if a is None or b is None:
                return None
            return False

        return Column(f, f"({self._name} OR {o._name})", self._is_agg or o._is_agg)

    def __invert__(self):
        return Column(lambda ctx: None if (v := self._eval(ctx)) is None else not v, f"(NOT {self._name})", self._is_agg)

    def isNull(self):
        return Column(lambda ctx: self._eval(ctx) is None, f"({self._name} IS NULL)", self._is_agg)

    def isNotNull(self):
        return Column(lambda ctx: self._eval(ctx) is not None, f"({self._name} IS NOT NULL)", self._is_agg)

    def isin(self, *vals):
        if len(vals) == 1 and isinstance(vals[0], (list, tuple, set)):
            vals = tuple(vals[0])

        def f(ctx):
            v = self._eval(ctx)
            if v is None:
                return None
            if v in vals:
                return True
            return None if None in vals else False

        return Column(f, f"({self._name} IN ({', '.join(map(repr, vals))}))", self._is_agg)

    def between(self, lo, hi):
        return (self >= lo) & (self <= hi)

    def contains(self, s):
        return self._bin(s, lambda a, b: b in a, "CONTAINS")

    def startswith(self, s):
        return self._bin(s, lambda a, b: a.startswith(b), "STARTSWITH")

    def endswith(self, s):
        return self._bin(s, lambda a, b: a.endswith(b), "ENDSWITH")

    def like(self, pattern):
        rx = "^" + "".join(".*" if ch == "%" else "." if ch == "_" else _re.escape(ch) for ch in pattern) + "$"
        return Column(lambda ctx: None if (v := self._eval(ctx)) is None else bool(_re.match(rx, str(v), _re.S)), f"{self._name} LIKE {pattern}", self._is_agg)

    def cast(self, t):
        tname = t if isinstance(t, str) else getattr(t, "simpleString", lambda: str(t))()
        return Column(lambda ctx: _cast(self._eval(ctx), tname), f"CAST({self._name} AS {tname.upper()})", self._is_agg)

    astype = cast

    # ordenação
    def _sorted(self, desc, nulls_first):
        c = Column(self._fn, self._name, self._is_agg, self._window)
        c._sort = (desc, nulls_first)
        return c

    def asc(self):
        return self._sorted(False, True)

    def asc_nulls_first(self):
        return self._sorted(False, True)

    def asc_nulls_last(self):
        return self._sorted(False, False)

    def desc(self):
        return self._sorted(True, False)

    def desc_nulls_first(self):
        return self._sorted(True, True)

    def desc_nulls_last(self):
        return self._sorted(True, False)

    # janelas
    def over(self, window):
        if not isinstance(window, WindowSpec):
            raise AnalysisException("over() precisa de uma janela: Window.partitionBy(...).orderBy(...)")
        if self._window is not None:
            kind, args = self._window
        elif self._is_agg:
            kind, args = "agg", (self,)
        else:
            raise AnalysisException(f"{self._name} não é uma função de janela nem uma agregação.")
        c = Column(None, self._name, False)
        c._window = (kind, args, window)
        return c

    # when/otherwise encadeado
    def when(self, cond, value):
        if not hasattr(self, "_cases"):
            raise AnalysisException("when() encadeado só funciona depois de F.when(...)")
        return _when(self._cases + [(_to_col(cond), lit(value))], None)

    def otherwise(self, value):
        if not hasattr(self, "_cases"):
            raise AnalysisException("otherwise() só funciona depois de F.when(...)")
        return _when(self._cases, lit(value))


def _when(cases, default):
    def f(ctx):
        for cond, val in cases:
            if cond._eval(ctx) is True:
                return val._eval(ctx)
        return default._eval(ctx) if default is not None else None

    name = "CASE " + " ".join(f"WHEN {c._name} THEN {v._name}" for c, v in cases) + (f" ELSE {default._name}" if default is not None else "") + " END"
    c = Column(f, name, any(x._is_agg or y._is_agg for x, y in cases) or bool(default is not None and default._is_agg))
    if default is None:
        c._cases = cases
    return c


def col(name):
    if not isinstance(name, str):
        raise AnalysisException("F.col() recebe o nome da coluna como texto.")
    return Column(lambda ctx: ctx.get(name), name, ref=(name, None))


column = col


def lit(v):
    if isinstance(v, Column):
        return v
    return Column(lambda ctx: v, _fmt(v) if not isinstance(v, str) else v)


def _fn1(name, op):
    def make(c, *extra):
        c = _to_col(c)
        return Column(lambda ctx: None if (v := c._eval(ctx)) is None else op(v, *extra), f"{name}({c._name})", c._is_agg)

    return make


lower = _fn1("lower", lambda v: str(v).lower())
upper = _fn1("upper", lambda v: str(v).upper())
trim = _fn1("trim", lambda v: str(v).strip(" "))
ltrim = _fn1("ltrim", lambda v: str(v).lstrip(" "))
rtrim = _fn1("rtrim", lambda v: str(v).rstrip(" "))
length = _fn1("length", lambda v: len(str(v)))
abs = _fn1("abs", lambda v: -v if v < 0 else v)  # noqa: A001
year = _fn1("year", lambda v: _parse_temporal(v, "date").year)
month = _fn1("month", lambda v: _parse_temporal(v, "date").month)
dayofmonth = _fn1("dayofmonth", lambda v: _parse_temporal(v, "date").day)
hour = _fn1("hour", lambda v: _parse_temporal(v, "timestamp").hour)


def floor(c):
    import math

    return _fn1("FLOOR", lambda v: int(math.floor(v)))(c)


def ceil(c):
    import math

    return _fn1("CEIL", lambda v: int(math.ceil(v)))(c)


def round(c, scale=0):  # noqa: A001
    c = _to_col(c)
    return Column(lambda ctx: _round_half_up(c._eval(ctx), scale), f"round({c._name}, {scale})", c._is_agg)


def to_date(c, fmt=None):
    c = _to_col(c)

    def f(ctx):
        v = c._eval(ctx)
        if v is None:
            return None
        if fmt:
            pyfmt = fmt.replace("yyyy", "%Y").replace("MM", "%m").replace("dd", "%d").replace("HH", "%H").replace("mm", "%M").replace("ss", "%S")
            try:
                return _dt.datetime.strptime(str(v), pyfmt).date()
            except ValueError:
                return None
        return _parse_temporal(v, "date")

    return Column(f, f"to_date({c._name})", c._is_agg)


def to_timestamp(c, fmt=None):
    c = _to_col(c)
    return Column(lambda ctx: _parse_temporal(c._eval(ctx), "timestamp"), f"to_timestamp({c._name})", c._is_agg)


def date_format(c, fmt):
    c = _to_col(c)
    pyfmt = fmt.replace("yyyy", "%Y").replace("MM", "%m").replace("dd", "%d").replace("HH", "%H").replace("mm", "%M").replace("ss", "%S")
    return Column(lambda ctx: None if (v := _parse_temporal(c._eval(ctx), "timestamp")) is None else v.strftime(pyfmt), f"date_format({c._name}, {fmt})", c._is_agg)


def datediff(end, start):
    e, s = _to_col(end), _to_col(start)

    def f(ctx):
        a, b = _parse_temporal(e._eval(ctx), "date"), _parse_temporal(s._eval(ctx), "date")
        return None if a is None or b is None else (a - b).days

    return Column(f, f"datediff({e._name}, {s._name})", e._is_agg or s._is_agg)


def date_add(c, days):
    c = _to_col(c)
    return Column(lambda ctx: None if (v := _parse_temporal(c._eval(ctx), "date")) is None else v + _dt.timedelta(days=days), f"date_add({c._name}, {days})", c._is_agg)


def date_sub(c, days):
    return date_add(c, -days)


def coalesce(*cols):
    cs = [_to_col(c) for c in cols]

    def f(ctx):
        for c in cs:
            v = c._eval(ctx)
            if v is not None:
                return v
        return None

    return Column(f, f"coalesce({', '.join(c._name for c in cs)})", any(c._is_agg for c in cs))


def concat(*cols):
    cs = [_to_col(c) for c in cols]

    def f(ctx):
        vals = [c._eval(ctx) for c in cs]
        return None if any(v is None for v in vals) else "".join(_fmt(v) for v in vals)

    return Column(f, f"concat({', '.join(c._name for c in cs)})", any(c._is_agg for c in cs))


def concat_ws(sep, *cols):
    cs = [_to_col(c) for c in cols]
    return Column(lambda ctx: sep.join(_fmt(v) for v in (c._eval(ctx) for c in cs) if v is not None), f"concat_ws({sep}, ...)", any(c._is_agg for c in cs))


def regexp_replace(c, pattern, replacement):
    c = _to_col(c)
    rep = _re.sub(r"\$(\d)", r"\\\1", replacement)
    return Column(lambda ctx: None if (v := c._eval(ctx)) is None else _re.sub(pattern, rep, str(v)), f"regexp_replace({c._name})", c._is_agg)


def substring(c, pos, length_):
    c = _to_col(c)
    start = _b.max(pos - 1, 0) if pos > 0 else pos
    return Column(lambda ctx: None if (v := c._eval(ctx)) is None else str(v)[start:start + length_] if start >= 0 else str(v)[start:][:length_], f"substring({c._name}, {pos}, {length_})", c._is_agg)


def greatest(*cols):
    cs = [_to_col(c) for c in cols]
    return Column(lambda ctx: _b.max((v for v in (c._eval(ctx) for c in cs) if v is not None), default=None), "greatest(...)", any(c._is_agg for c in cs))


def least(*cols):
    cs = [_to_col(c) for c in cols]
    return Column(lambda ctx: _b.min((v for v in (c._eval(ctx) for c in cs) if v is not None), default=None), "least(...)", any(c._is_agg for c in cs))


def when(cond, value):
    return _when([(_to_col(cond), lit(value))], None)


def broadcast(df):
    # Dica de otimização para joins com tabelas pequenas; não muda o resultado.
    _session._broadcasts += 1
    return df


def isnull(c):
    return _to_col(c).isNull()


# --------------------------------------------------------------- agregações

def _agg(name, c, reducer):
    c = col(c) if isinstance(c, str) and c != "*" else c

    def f(ctx):
        if not isinstance(ctx, _GroupCtx):
            raise AnalysisException(f"{name}() é uma agregação: use dentro de groupBy(...).agg(...) ou de select() sem outras colunas.")
        return reducer([c._eval(r) if isinstance(c, Column) else 1 for r in ctx.rows])

    label = c._name if isinstance(c, Column) else "1"
    return Column(f, f"{name}({label})", True)


def _nn(vals):
    return [v for v in vals if v is not None]


def sum(c):  # noqa: A001
    return _agg("sum", c, lambda vs: None if not _nn(vs) else _ft.reduce(lambda a, b: a + b, _nn(vs)))


def count(c):
    if isinstance(c, str) and c == "*":
        return _agg("count", "*", lambda vs: len(vs))
    return _agg("count", c, lambda vs: len(_nn(vs)))


def avg(c):
    return _agg("avg", c, lambda vs: None if not _nn(vs) else float(_ft.reduce(lambda a, b: a + b, _nn(vs))) / len(_nn(vs)))


mean = avg


def max(c):  # noqa: A001
    return _agg("max", c, lambda vs: None if not _nn(vs) else _ft.reduce(lambda a, b: a if a >= b else b, _nn(vs)))


def min(c):  # noqa: A001
    return _agg("min", c, lambda vs: None if not _nn(vs) else _ft.reduce(lambda a, b: a if a <= b else b, _nn(vs)))


def countDistinct(c, *more):
    cs = [_to_col(x) for x in (c,) + more]

    def f(ctx):
        if not isinstance(ctx, _GroupCtx):
            raise AnalysisException("countDistinct() é uma agregação: use dentro de groupBy(...).agg(...).")
        seen = set()
        for r in ctx.rows:
            vals = tuple(x._eval(r) for x in cs)
            if all(v is not None for v in vals):
                seen.add(vals)
        return len(seen)

    return Column(f, f"count(DISTINCT {', '.join(x._name for x in cs)})", True)


count_distinct = countDistinct


def first(c, ignorenulls=False):
    return _agg("first", c, lambda vs: next((v for v in vs if v is not None), None) if ignorenulls else (vs[0] if vs else None))


def collect_list(c):
    return _agg("collect_list", c, lambda vs: _nn(vs))


def collect_set(c):
    return _agg("collect_set", c, lambda vs: list(dict.fromkeys(_nn(vs))))


# ------------------------------------------------------------------ janelas

class WindowSpec:
    def __init__(self, partition=(), order=()):
        self._partition = [_to_col(c) for c in partition]
        self._order = [_to_col(c) for c in order]

    def partitionBy(self, *cols):
        if len(cols) == 1 and isinstance(cols[0], (list, tuple)):
            cols = tuple(cols[0])
        return WindowSpec(cols, self._order)

    def orderBy(self, *cols):
        if len(cols) == 1 and isinstance(cols[0], (list, tuple)):
            cols = tuple(cols[0])
        return WindowSpec(self._partition, cols)

    def rowsBetween(self, start, end):
        raise AnalysisException("rowsBetween não é suportado no simulador.")

    rangeBetween = rowsBetween


class Window:
    unboundedPreceding = -(1 << 62)
    unboundedFollowing = 1 << 62
    currentRow = 0

    @staticmethod
    def partitionBy(*cols):
        return WindowSpec().partitionBy(*cols)

    @staticmethod
    def orderBy(*cols):
        return WindowSpec().orderBy(*cols)


def _win(kind, *args):
    c = Column(None, f"{kind}()")
    c._window = (kind, args)
    return c


def row_number():
    return _win("row_number")


def rank():
    return _win("rank")


def dense_rank():
    return _win("dense_rank")


def lag(c, offset=1, default=None):
    return _win("lag", _to_col(c), offset, default)


def lead(c, offset=1, default=None):
    return _win("lead", _to_col(c), offset, default)


def _sort_key_cmp(order_cols):
    def cmp(a, b):
        for (desc, nulls_first), va, vb in zip([c._sort or (False, True) for c in order_cols], a, b):
            if va is None and vb is None:
                continue
            if va is None:
                return -1 if nulls_first else 1
            if vb is None:
                return 1 if nulls_first else -1
            va, vb = _coerce_pair(va, vb)
            if va == vb:
                continue
            r = -1 if va < vb else 1
            return -r if desc else r
        return 0

    return cmp


def _compute_window(df, wcol):
    kind, args, spec = wcol._window
    ctxs = [df._ctx(r) for r in df._rows]
    groups = {}
    for i, ctx in enumerate(ctxs):
        key = tuple(c._eval(ctx) for c in spec._partition)
        groups.setdefault(key, []).append(i)
    out = [None] * len(ctxs)
    for idxs in groups.values():
        keys = {i: [c._eval(ctxs[i]) for c in spec._order] for i in idxs}
        cmp = _sort_key_cmp(spec._order)
        if spec._order:
            idxs = sorted(idxs, key=_ft.cmp_to_key(lambda a, b: cmp(keys[a], keys[b])))
        elif kind in ("row_number", "rank", "dense_rank", "lag", "lead"):
            raise AnalysisException(f"{kind}() precisa de orderBy na janela.")
        rank_, dense = 0, 0
        for pos, i in enumerate(idxs):
            if kind == "row_number":
                out[i] = pos + 1
            elif kind in ("rank", "dense_rank"):
                if pos == 0 or cmp(keys[idxs[pos - 1]], keys[i]) != 0:
                    rank_ = pos + 1
                    dense += 1
                out[i] = rank_ if kind == "rank" else dense
            elif kind in ("lag", "lead"):
                c, offset, default = args
                j = pos - offset if kind == "lag" else pos + offset
                out[i] = c._eval(ctxs[idxs[j]]) if 0 <= j < len(idxs) else default
            elif kind == "agg":
                (agg_col,) = args
                if spec._order:
                    peers = [k for k in idxs if cmp(keys[k], keys[i]) <= 0]
                else:
                    peers = idxs
                out[i] = agg_col._eval(_GroupCtx([], [], [ctxs[k] for k in peers]))
    return out


# ---------------------------------------------------------------- DataFrame

def _flatten(cols):
    if len(cols) == 1 and isinstance(cols[0], (list, tuple)):
        return list(cols[0])
    return list(cols)


_ids = iter(range(1, 1 << 30))


class DataFrame:
    def __init__(self, cols, rows, origins=None):
        self._cols = list(cols)
        self._rows = [tuple(r) for r in rows]
        self._id = next(_ids)
        self._origins = list(origins) if origins is not None else [self._id] * len(self._cols)

    def _ctx(self, values):
        return _RowCtx(self._cols, self._origins, values)

    def _new(self, cols, rows, origins=None):
        df = DataFrame(cols, rows, origins)
        if origins is None:
            df._origins = [df._id] * len(df._cols)
        return df

    @property
    def columns(self):
        return list(self._cols)

    def __getitem__(self, name):
        if isinstance(name, str):
            if name not in self._cols:
                raise AnalysisException(f"A coluna '{name}' não existe. Colunas disponíveis: {', '.join(self._cols)}")
            origin = self._origins[self._cols.index(name)]
            return Column(lambda ctx: ctx.get(name, origin), name, ref=(name, origin))
        raise AnalysisException("Use df['nome_da_coluna'].")

    def __getattr__(self, name):
        if name.startswith("_"):
            raise AttributeError(name)
        if name in self.__dict__.get("_cols", []):
            return self[name]
        raise AttributeError(f"'DataFrame' não tem o atributo '{name}'")

    # ---- projeções
    def _expand(self, cols):
        out = []
        for c in _flatten(cols):
            if isinstance(c, str) and c == "*":
                out.extend(self[x] if self._cols.count(x) == 1 else Column(lambda ctx, i=i: ctx.values[i], x) for i, x in enumerate(self._cols))
            else:
                out.append(_to_col(c))
        return out

    def select(self, *cols):
        cs = self._expand(cols)
        if any(c._is_agg for c in cs if c._window is None):
            return self.groupBy().agg(*cs)
        values = []
        win = {k: _compute_window(self, c) for k, c in enumerate(cs) if c._window is not None}
        for n, r in enumerate(self._rows):
            ctx = self._ctx(r)
            values.append(tuple(win[k][n] if k in win else c._eval(ctx) for k, c in enumerate(cs)))
        origins = [self._origins[self._cols.index(c._ref[0])] if c._ref and c._ref[0] in self._cols and c._name == c._ref[0] else None for c in cs]
        df = self._new([c._name for c in cs], values)
        df._origins = [o if o is not None else df._id for o in origins]
        return df

    def withColumn(self, name, c):
        if not isinstance(c, Column):
            raise AnalysisException("withColumn precisa de uma coluna: use F.lit(valor) para constantes.")
        if c._window is not None:
            vals = _compute_window(self, c)
        elif c._is_agg:
            raise AnalysisException("Agregação em withColumn: use groupBy().agg() ou uma janela com .over().")
        else:
            vals = [c._eval(self._ctx(r)) for r in self._rows]
        if name in self._cols:
            i = self._cols.index(name)
            rows = [r[:i] + (v,) + r[i + 1:] for r, v in zip(self._rows, vals)]
            return self._new(self._cols, rows, self._origins)
        df = self._new(self._cols + [name], [r + (v,) for r, v in zip(self._rows, vals)])
        df._origins = self._origins + [df._id]
        return df

    def withColumns(self, mapping):
        df = self
        for k, v in mapping.items():
            df = df.withColumn(k, v)
        return df

    def withColumnRenamed(self, old, new):
        return self._new([new if c == old else c for c in self._cols], self._rows, self._origins)

    def toDF(self, *names):
        if len(names) != len(self._cols):
            raise AnalysisException("toDF precisa de um nome para cada coluna.")
        return self._new(list(names), self._rows)

    def drop(self, *names):
        names = [n._name if isinstance(n, Column) else n for n in names]
        keep = [i for i, c in enumerate(self._cols) if c not in names]
        return self._new([self._cols[i] for i in keep], [tuple(r[i] for i in keep) for r in self._rows], [self._origins[i] for i in keep])

    def alias(self, name):
        return self

    # ---- filtros
    def filter(self, cond):
        if isinstance(cond, str):
            raise AnalysisException("O simulador não interpreta condições em texto. Use colunas: df.filter(F.col('status') == 'pago'). (No Databricks, os dois jeitos funcionam.)")
        rows = [r for r in self._rows if cond._eval(self._ctx(r)) is True]
        return self._new(self._cols, rows, self._origins)

    where = filter

    def distinct(self):
        seen, rows = set(), []
        for r in self._rows:
            key = tuple(repr(v) for v in r)
            if key not in seen:
                seen.add(key)
                rows.append(r)
        return self._new(self._cols, rows, self._origins)

    def dropDuplicates(self, subset=None):
        if subset is None:
            return self.distinct()
        idx = [self._cols.index(c) for c in subset]
        seen, rows = set(), []
        for r in self._rows:
            key = tuple(repr(r[i]) for i in idx)
            if key not in seen:
                seen.add(key)
                rows.append(r)
        return self._new(self._cols, rows, self._origins)

    drop_duplicates = dropDuplicates

    def dropna(self, how="any", subset=None):
        idx = [self._cols.index(c) for c in (subset or self._cols)]
        test = all if how == "all" else any
        return self._new(self._cols, [r for r in self._rows if not test(r[i] is None for i in idx)], self._origins)

    def fillna(self, value, subset=None):
        names = subset or self._cols
        rows = []
        for r in self._rows:
            new = list(r)
            for i, c in enumerate(self._cols):
                if c in names and new[i] is None:
                    if isinstance(value, dict):
                        if c in value:
                            new[i] = value[c]
                    elif isinstance(value, str) == isinstance(new[i], str) or True:
                        new[i] = value
            rows.append(tuple(new))
        return self._new(self._cols, rows, self._origins)

    # ---- ordenação e corte
    def orderBy(self, *cols, ascending=None):
        cs = self._expand(cols)
        if ascending is not None:
            flags = ascending if isinstance(ascending, (list, tuple)) else [ascending] * len(cs)
            cs = [c.asc() if a else c.desc() for c, a in zip(cs, flags)]
        cmp = _sort_key_cmp(cs)
        keyed = [([c._eval(self._ctx(r)) for c in cs], r) for r in self._rows]
        keyed.sort(key=_ft.cmp_to_key(lambda a, b: cmp(a[0], b[0])))
        return self._new(self._cols, [r for _, r in keyed], self._origins)

    sort = orderBy

    def limit(self, n):
        return self._new(self._cols, self._rows[:n], self._origins)

    # ---- agrupamento e junção
    def groupBy(self, *cols):
        return GroupedData(self, self._expand(cols))

    groupby = groupBy

    def agg(self, *aggs):
        return self.groupBy().agg(*aggs)

    def join(self, other, on=None, how="inner"):
        how = (how or "inner").lower().replace("_", "")
        aliases = {"leftouter": "left", "rightouter": "right", "outer": "full", "fullouter": "full", "semi": "leftsemi", "anti": "leftanti"}
        how = aliases.get(how, how)
        if how not in ("inner", "left", "right", "full", "leftsemi", "leftanti", "cross"):
            raise AnalysisException(f"Tipo de join '{how}' não suportado.")
        if isinstance(on, str):
            on = [on]
        using = isinstance(on, list) and all(isinstance(x, str) for x in on)
        cols = self._cols + other._cols
        origins = self._origins + other._origins

        def ctx_of(lv, rv):
            return _RowCtx(cols, origins, lv + rv)

        if using:
            for k in on:
                if k not in self._cols or k not in other._cols:
                    raise AnalysisException(f"A coluna de junção '{k}' precisa existir nos dois DataFrames.")
            li = [self._cols.index(k) for k in on]
            ri = [other._cols.index(k) for k in on]

            def match(lv, rv):
                lk, rk = [lv[i] for i in li], [rv[i] for i in ri]
                return all(a is not None and b is not None and a == b for a, b in zip(lk, rk))
        elif on is None:
            if how != "cross":
                how = "cross" if how == "inner" else how

            def match(lv, rv):
                return True
        else:
            cond = on if isinstance(on, Column) else _ft.reduce(lambda a, b: a & b, on)

            def match(lv, rv):
                return cond._eval(ctx_of(lv, rv)) is True

        nl, nr = [None] * len(self._cols), [None] * len(other._cols)
        pairs, right_used = [], set()
        for lv in self._rows:
            hits = [j for j, rv in enumerate(other._rows) if match(lv, rv)]
            if how == "leftsemi":
                if hits:
                    pairs.append((lv, None))
                continue
            if how == "leftanti":
                if not hits:
                    pairs.append((lv, None))
                continue
            for j in hits:
                pairs.append((lv, other._rows[j]))
                right_used.add(j)
            if not hits and how in ("left", "full"):
                pairs.append((lv, tuple(nr)))
        if how in ("right", "full"):
            for j, rv in enumerate(other._rows):
                if j not in right_used:
                    pairs.append((tuple(nl), rv))
        if how in ("leftsemi", "leftanti"):
            return self._new(self._cols, [lv for lv, _ in pairs], self._origins)
        if using:
            keep_r = [i for i, c in enumerate(other._cols) if c not in on]
            out_cols = list(on) + [c for c in self._cols if c not in on] + [other._cols[i] for i in keep_r]
            rows = []
            for lv, rv in pairs:
                keys = []
                for k in on:
                    a, b = lv[self._cols.index(k)], rv[other._cols.index(k)]
                    keys.append(a if a is not None else b)
                rest_l = [v for c, v in zip(self._cols, lv) if c not in on]
                rows.append(tuple(keys + rest_l + [rv[i] for i in keep_r]))
            df = self._new(out_cols, rows)
            df._origins = [df._id] * len(on) + [o for c, o in zip(self._cols, self._origins) if c not in on] + [other._origins[i] for i in keep_r]
            return df
        df = self._new(cols, [lv + rv for lv, rv in pairs])
        df._origins = origins
        return df

    def crossJoin(self, other):
        return self.join(other, None, "cross")

    def union(self, other):
        if len(other._cols) != len(self._cols):
            raise AnalysisException("union exige o mesmo número de colunas (a junção é por posição).")
        return self._new(self._cols, self._rows + other._rows)

    unionAll = union

    def unionByName(self, other, allowMissingColumns=False):
        if not allowMissingColumns and set(other._cols) != set(self._cols):
            raise AnalysisException("unionByName: as colunas são diferentes. Use allowMissingColumns=True para completar com nulos.")
        cols = self._cols + [c for c in other._cols if c not in self._cols]
        rows = [r + (None,) * (len(cols) - len(self._cols)) for r in self._rows]
        for r in other._rows:
            d = dict(zip(other._cols, r))
            rows.append(tuple(d.get(c) for c in cols))
        return self._new(cols, rows)

    # ---- ações
    def collect(self):
        return [Row._make(self._cols, r) for r in self._rows]

    def count(self):
        return len(self._rows)

    def first(self):
        rows = self.collect()
        return rows[0] if rows else None

    def head(self, n=None):
        return self.first() if n is None else self.collect()[:n]

    def take(self, n):
        return self.collect()[:n]

    def isEmpty(self):
        return not self._rows

    def show(self, n=20, truncate=True, vertical=False):
        rows = [[_fmt(v) for v in r] for r in self._rows[:n]]
        if truncate:
            w = 20 if truncate is True else int(truncate)
            rows = [[v if len(v) <= w else v[: w - 3] + "..." for v in r] for r in rows]
        widths = [_b.max([len(c)] + [len(r[i]) for r in rows]) for i, c in enumerate(self._cols)]
        sep = "+" + "+".join("-" * w for w in widths) + "+"
        print(sep)
        print("|" + "|".join(c.rjust(w) for c, w in zip(self._cols, widths)) + "|")
        print(sep)
        for r in rows:
            print("|" + "|".join(v.rjust(w) for v, w in zip(r, widths)) + "|")
        print(sep)
        if len(self._rows) > n:
            print(f"only showing top {n} rows")

    def printSchema(self):
        print("root")
        for i, c in enumerate(self._cols):
            v = next((r[i] for r in self._rows if r[i] is not None), None)
            t = {bool: "boolean", int: "long", float: "double", str: "string", _dt.date: "date", _dt.datetime: "timestamp", _dec.Decimal: "decimal"}.get(type(v), "void")
            print(f" |-- {c}: {t} (nullable = true)")

    def createOrReplaceTempView(self, name):
        _session._views[name] = self

    def cache(self):
        return self

    persist = cache

    def repartition(self, *args, **kwargs):
        return self

    coalesce = repartition

    def explain(self, *args, **kwargs):
        print("(o simulador não tem plano de execução; no Databricks, df.explain() mostra o plano físico)")

    def __repr__(self):
        return "DataFrame[" + ", ".join(self._cols) + "]"


class GroupedData:
    def __init__(self, df, keys):
        self._df, self._keys = df, keys

    def agg(self, *aggs):
        if len(aggs) == 1 and isinstance(aggs[0], dict):
            fns = {"sum": sum, "count": count, "avg": avg, "mean": avg, "max": max, "min": min}
            aggs = tuple(fns[f](c).alias(f"{f}({c})") for c, f in aggs[0].items())
        aggs = [_to_col(a) for a in aggs]
        for a in aggs:
            if not a._is_agg:
                raise AnalysisException(f"'{a._name}' não é uma agregação. Em agg() use F.sum, F.count, F.avg, F.max, F.min...")
        groups = {}
        order = []
        for r in self._df._rows:
            ctx = self._df._ctx(r)
            key = tuple(k._eval(ctx) for k in self._keys)
            hk = tuple(repr(v) for v in key)
            if hk not in groups:
                groups[hk] = (key, [])
                order.append(hk)
            groups[hk][1].append(ctx)
        if not self._keys and not order:
            groups[()] = ((), [])
            order.append(())
        key_names = [k._name for k in self._keys]
        rows = []
        for hk in order:
            key, ctxs = groups[hk]
            gctx = _GroupCtx(key_names, list(key), ctxs)
            rows.append(tuple(key) + tuple(a._eval(gctx) for a in aggs))
        return self._df._new(key_names + [a._name for a in aggs], rows)

    def count(self):
        return self.agg(count("*").alias("count"))

    def _simple(self, fn, cols):
        return self.agg(*[fn(c) for c in cols])

    def sum(self, *cols):
        return self._simple(sum, cols)

    def avg(self, *cols):
        return self._simple(avg, cols)

    mean = avg

    def max(self, *cols):
        return self._simple(max, cols)

    def min(self, *cols):
        return self._simple(min, cols)


# ------------------------------------------------------------------ sessão

class _Reader:
    def __getattr__(self, name):
        raise AnalysisException("O simulador não lê arquivos nem tabelas: os dados dos exercícios já vêm prontos em DataFrames. No Databricks, use spark.read.table('catalogo.schema.tabela').")


class SparkSession:
    class _Builder:
        def appName(self, *_):
            return self

        def master(self, *_):
            return self

        def config(self, *_, **__):
            return self

        def getOrCreate(self):
            return _session

    builder = _Builder()

    def __init__(self):
        self._views = {}
        self._broadcasts = 0
        self.read = _Reader()

    def createDataFrame(self, data, schema=None):
        data = list(data)
        names = None
        if isinstance(schema, StructType):
            names = [f.name for f in schema.fields]
        elif isinstance(schema, str):
            names = [p.strip().split()[0] for p in schema.split(",")]
        elif isinstance(schema, (list, tuple)):
            names = list(schema)
        rows = []
        for item in data:
            if isinstance(item, dict):
                if names is None:
                    names = list(item.keys())
                rows.append(tuple(item.get(n) for n in names))
            elif isinstance(item, Row) and item.__fields__:
                if names is None:
                    names = list(item.__fields__)
                rows.append(tuple(item[n] for n in names) if set(item.__fields__) == set(names) else tuple(item))
            else:
                rows.append(tuple(item))
        if names is None:
            names = [f"_{i + 1}" for i in range(len(rows[0]) if rows else 0)]
        if isinstance(schema, StructType):
            casts = [f.dataType.simpleString() for f in schema.fields]
            rows = [tuple(_cast(v, t) if not isinstance(v, (_dt.date, _dt.datetime)) else v for v, t in zip(r, casts)) for r in rows]
        return DataFrame(names, rows)

    def table(self, name):
        if name in self._views:
            return self._views[name]
        raise AnalysisException(f"Tabela ou view '{name}' não encontrada.")

    def sql(self, query, *args, **kwargs):
        raise AnalysisException("O simulador não executa spark.sql(). Use a API de DataFrame; no Databricks, spark.sql() também funciona.")

    def range(self, start, end=None, step=1):
        if end is None:
            start, end = 0, start
        return DataFrame(["id"], [(i,) for i in range(start, end, step)])


# ------------------------------------------------------------------- tipos

class DataType:
    _name = "string"

    def simpleString(self):
        return self._name

    def __repr__(self):
        return type(self).__name__ + "()"


def _dtype(name, s):
    return type(name, (DataType,), {"_name": s})


StringType = _dtype("StringType", "string")
IntegerType = _dtype("IntegerType", "int")
LongType = _dtype("LongType", "bigint")
DoubleType = _dtype("DoubleType", "double")
FloatType = _dtype("FloatType", "double")
BooleanType = _dtype("BooleanType", "boolean")
DateType = _dtype("DateType", "date")
TimestampType = _dtype("TimestampType", "timestamp")


class DecimalType(DataType):
    def __init__(self, precision=10, scale=0):
        self._name = f"decimal({precision},{scale})"


class StructField:
    def __init__(self, name, dataType, nullable=True):
        self.name, self.dataType, self.nullable = name, dataType, nullable


class StructType:
    def __init__(self, fields=None):
        self.fields = list(fields or [])

    def add(self, name, dataType, nullable=True):
        self.fields.append(StructField(name, dataType if isinstance(dataType, DataType) else _dtype("T", dataType)(), nullable))
        return self


# --------------------------------------------- registro como módulo pyspark

_session = SparkSession()
spark = _session

_F_NAMES = [
    "col", "column", "lit", "when", "coalesce", "lower", "upper", "trim", "ltrim", "rtrim", "length", "abs", "floor", "ceil",
    "round", "to_date", "to_timestamp", "date_format", "datediff", "date_add", "date_sub", "year", "month", "dayofmonth", "hour",
    "concat", "concat_ws", "regexp_replace", "substring", "greatest", "least", "isnull", "sum", "count", "avg", "mean", "max", "min",
    "countDistinct", "count_distinct", "broadcast", "first", "collect_list", "collect_set", "row_number", "rank", "dense_rank", "lag", "lead",
]
_g = globals()
_functions = _types.ModuleType("pyspark.sql.functions")
for _n in _F_NAMES:
    setattr(_functions, _n, _g[_n])

_window_mod = _types.ModuleType("pyspark.sql.window")
_window_mod.Window = Window
_window_mod.WindowSpec = WindowSpec

_types_mod = _types.ModuleType("pyspark.sql.types")
for _n in ["DataType", "StringType", "IntegerType", "LongType", "DoubleType", "FloatType", "BooleanType", "DateType", "TimestampType", "DecimalType", "StructField", "StructType"]:
    setattr(_types_mod, _n, _g[_n])

_sql_mod = _types.ModuleType("pyspark.sql")
_sql_mod.SparkSession = SparkSession
_sql_mod.DataFrame = DataFrame
_sql_mod.Column = Column
_sql_mod.Row = Row
_sql_mod.Window = Window
_sql_mod.functions = _functions
_sql_mod.window = _window_mod
_sql_mod.types = _types_mod

_errors_mod = _types.ModuleType("pyspark.errors")
_errors_mod.AnalysisException = AnalysisException
_utils_mod = _types.ModuleType("pyspark.sql.utils")
_utils_mod.AnalysisException = AnalysisException

_root = _types.ModuleType("pyspark")
_root.sql = _sql_mod
_root.errors = _errors_mod
_root.__version__ = "simulador-codice"

_sys.modules.update({
    "pyspark": _root,
    "pyspark.sql": _sql_mod,
    "pyspark.sql.functions": _functions,
    "pyspark.sql.window": _window_mod,
    "pyspark.sql.types": _types_mod,
    "pyspark.sql.utils": _utils_mod,
    "pyspark.errors": _errors_mod,
})


def linhas(df, ordem=None):
    """Ajuda dos testes: devolve as linhas como dicionários, opcionalmente ordenadas por colunas."""
    rows = [r.asDict() for r in df.collect()]
    if ordem:
        keys = [ordem] if isinstance(ordem, str) else list(ordem)
        rows.sort(key=lambda d: tuple((d[k] is not None, d[k]) for k in keys))
    return rows
