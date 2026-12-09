import { Book } from '../types/book';
import { comoInternetFuncionaBook } from './como-a-internet-funciona';
import { metaAprenderLendoBook } from './meta-aprender-lendo';

const generatedBookModules = import.meta.glob('./generated/*.json', {
  eager: true,
  import: 'default',
}) as Record<string, Book>;

const generatedBooks = Object.values(generatedBookModules);

export const BUILT_IN_BOOKS: Book[] = [
  metaAprenderLendoBook,
  comoInternetFuncionaBook,
  ...generatedBooks,
];
