import { SYNAPSE_CONCEPTS } from "./generated/synapse-concepts";
import type { SynapseConcept } from "@/types/synapse";

export { SYNAPSE_CONCEPTS };

export const getConcept = (id: string): SynapseConcept | undefined => SYNAPSE_CONCEPTS.find((c) => c.id === id);
