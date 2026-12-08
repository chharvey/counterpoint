import type {TYPE} from '../../typer/index.ts';
import {OpCode} from './Opcode.ts';
import {Value} from './Value.ts';
import type {ValueTac} from './ValueTac.ts';



/** Read an entry of a tuple. */
export class TupleGet extends Value {
	public constructor(
		public          readonly tuple:    ValueTac,
		public          readonly accessor: bigint,
		public override readonly type:     TYPE.Type,
	) {
		super(OpCode.TUPLE_GET, type);
	}

	public override toString(): string {
		return super.toString(this.accessor, this.tuple); // static accessor before collection
	}
}
