import type { Formula, Rules } from "../engine.ts";

export type Note = {
  label: string;
  detail?: string;
  unit?: "USD" | "%" | "customers" | "Enterprise units" | "months" | "quarters";
  filing?: number;
  comparison?: string;
  evidence?: string[];
};

export class Book {
  readonly inputs: Record<string, string> = {};
  readonly rules: Rules = {};
  readonly notes: Record<string, Note> = {};

  private define(id: string, note: Note) {
    if (Object.hasOwn(this.notes, id)) throw new Error(`Duplicate cell ${id}`);
    this.notes[id] = note;
    return id;
  }
  input(id: string, value: number | string, note: Note) {
    this.define(id, note);
    this.inputs[id] = String(value);
    return id;
  }
  calc(id: string, note: Note | string, op: Formula["op"], ...refs: string[]) {
    this.define(id, typeof note === "string" ? { label: note } : note);
    this.rules[id] = { op, refs };
    return id;
  }
}
