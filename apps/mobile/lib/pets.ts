import type { PetInput, PetRecord } from "@proot/shared";

/** The editable fields of a saved pet, ready to PATCH back (photo stays as its URL, which keeps it). */
export function petToInput(pet: PetRecord): PetInput {
  const { id: _id, userId: _userId, age: _age, createdAt: _createdAt, updatedAt: _updatedAt, ...input } = pet;
  return input;
}
