import type {TYPE} from '../../typer/index.ts';
import {Validator} from '../../validator/index.ts';
import {OpCode} from './Opcode.ts';
import {Value} from './Value.ts';
import type {ValueTac} from './ValueTac.ts';



/** Create a record. */
export class RecordNew extends Value {
	public constructor(
		public          readonly props: ReadonlyMap<bigint, ValueTac>,
		public override readonly type:  TYPE.Record,
	) {
		super(OpCode.RECORD_NEW, type);
	}

	public override toString(): string {
		return super.toString(...this.props.entries().map(([keyid, value]) => `@${Validator.unhashIdentifierId(keyid)}->${value}`));
	}
}
