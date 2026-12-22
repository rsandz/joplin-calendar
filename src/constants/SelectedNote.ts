import Note from "./Note";

/**
 * The parts of the selected note that the panel needs.
 */
type SelectedNote = Pick<Note, "id" | "parent_id">;

export default SelectedNote;
