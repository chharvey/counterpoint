import type {TYPE} from '../../typer/index.ts';
import {OpCode} from './Opcode.ts';
import {Value} from './Value.ts';
import type {ValueTac} from './ValueTac.ts';



/** Call a function or constructor. */
export class Call extends Value {
	public constructor(
		public readonly callable: ValueTac,
		public readonly args:     readonly (ValueTac | undefined)[],
		return_type: TYPE.Type | null,
	) {
		super(OpCode.CALL, return_type);
	}

	public override toString(): string {
		return super.toString(this.callable, ...this.args.map((arg) => arg ? arg.toString() : 'nil'));
	}
}
