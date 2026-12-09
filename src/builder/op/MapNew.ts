import type {TYPE} from '../../typer/index.ts';
import {OpCode} from './Opcode.ts';
import {Value} from './Value.ts';
import type {ValueTac} from './ValueTac.ts';



/** Create a Map. */
export class MapNew extends Value {
	public constructor(
		public          readonly cases: ReadonlyMap<ValueTac, ValueTac>,
		public override readonly type:  TYPE.Type,
	) {
		super(OpCode.MAP_NEW, type);
	}

	public override toString(): string {
		return super.toString(...this.cases.entries().map(([ant, con]) => `${ant}->${con}`));
	}
}
