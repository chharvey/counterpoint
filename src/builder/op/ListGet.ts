import type {TYPE} from '../../typer/index.ts';
import {OpCode} from './Opcode.ts';
import {Value} from './Value.ts';
import type {ValueTac} from './ValueTac.ts';



/** Read an entry of a List. */
export class ListGet extends Value {
	public constructor(
		public          readonly list:  ValueTac,
		public          readonly index: ValueTac,
		public override readonly type:  TYPE.Type,
	) {
		super(OpCode.LIST_GET, type);
	}

	public override toString(): string {
		return super.toString(this.list, this.index); // dynamic accessor after collection
	}
}
