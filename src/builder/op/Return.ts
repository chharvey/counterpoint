import {OpCode} from './Opcode.ts';
import type {Value} from './Value.ts';
import {Instruction} from './Instruction.ts';



/** Return a value from a function. */
export class Return extends Instruction {
	public constructor(
		/** Whether this return completes normally or abruptly (a panic). */
		public readonly isReturn:   boolean,
		public readonly value:      Value,
		public readonly isTailCall: boolean,
	) {
		super(isTailCall ? OpCode.RETURN_CALL : OpCode.RETURN);
	}

	public override toString(): string {
		return this.isTailCall
			? this.value.toString().replace('CALL', 'RETURN.CALL')
			: super.toString(...(this.isReturn ? [this.value, 'nil'] : ['nil', this.value]));
	}
}
