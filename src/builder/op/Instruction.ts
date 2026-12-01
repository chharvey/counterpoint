import {
	Drop,
	Decl,
	Set as OpSet,
	EnvPush,
	EnvSet,
	CollectionDynamicSet,
	CollectionDynamicCopy,
	Return,
} from './index.ts';
import {Opcode} from './Opcode.ts';



export abstract class InstrVisitor<T> {
	/* eslint-disable @stylistic/space-before-function-paren */
	public visitDrop                  (instr: Drop):                  T { return this.defaultVisit(instr); }
	public visitDecl                  (instr: Decl):                  T { return this.defaultVisit(instr); }
	public visitSet                   (instr: OpSet):                 T { return this.defaultVisit(instr); }
	public visitEnvPush               (instr: EnvPush):               T { return this.defaultVisit(instr); }
	public visitEnvSet                (instr: EnvSet):                T { return this.defaultVisit(instr); }
	public visitCollectionDynamicSet  (instr: CollectionDynamicSet):  T { return this.defaultVisit(instr); }
	public visitCollectionDynamicCopy (instr: CollectionDynamicCopy): T { return this.defaultVisit(instr); }
	public visitReturn                (term: Return):                 T { return this.defaultVisit(term); }
	/* eslint-enable @stylistic/space-before-function-paren */

	public abstract defaultVisit(instr: Instruction): T;

	/** @final */
	public visit(instr: Instruction): T {
		switch (instr.constructor) {
			case Drop:                  { return this.visitDrop                  (instr as Drop); }
			case Decl:                  { return this.visitDecl                  (instr as Decl); }
			case OpSet:                 { return this.visitSet                   (instr as OpSet); }
			case EnvPush:               { return this.visitEnvPush               (instr as EnvPush); }
			case EnvSet:                { return this.visitEnvSet                (instr as EnvSet); }
			case CollectionDynamicSet:  { return this.visitCollectionDynamicSet  (instr as CollectionDynamicSet); }
			case CollectionDynamicCopy: { return this.visitCollectionDynamicCopy (instr as CollectionDynamicCopy); }
			case Return:                { return this.visitReturn                (instr as Return); }

			default: { return this.defaultVisit(instr); }
		}
	}
}



/**
 * An Instruction is what can be pushed to a CFG Node’s instruction array.
 *
 * Known subclasses:
 * - Drop
 * - Decl
 * - OpSet
 * - EnvPush
 * - EnvSet
 * - CollectionDynamicSet
 * - CollectionDynamicCopy
 * - Return
 */
export abstract class Instruction extends Opcode {
}
