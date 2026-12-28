export { SbcBookReader, type BookReaderPage, type BookReaderState } from './SbcBookReader.ts';
export { handleBookReaderKeyDown, restoreBookReaderFocus } from './helpers/bookReaderEvents.ts';
export {
  computeReaderStep,
  renderReaderPagesHtml,
  resolveStageKeyCommand,
  type ReaderStageCommand,
} from './helpers/bookReaderHelpers.ts';
