import type {TYPE} from '../../typer/index.ts';
import {
	builder_symbol_name,
	type Builder,
} from '../Builder.ts';
import {OpCode} from './Opcode.ts';
import {Value} from './Value.ts';



/** Create a Function. */
export class FuncNew extends Value {
	public constructor(
		public override readonly type:     TYPE.Function,
		public          readonly tempName: string,
		public          readonly source:   string,
		public          readonly builder:  Builder,
	) {
		super(OpCode.FUNC_NEW, type);
	}

	public override toString(): string {
		return super.toString(
			this.tempName,
			this.builder.captures.length ? `(CAPTURES ${this.builder.captures.map(([s]) => builder_symbol_name(s)).join(' ')})` : '',
			this.builder.params  .length ? `(PARAMETERS ${this.builder.params.map(([s]) => builder_symbol_name(s)).join(' ')})` : '',
			`{\n${this.builder.print()}\n}`,
		);
	}
}
