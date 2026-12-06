import * as assert from 'node:assert';
import * as xjs from 'extrajs';
import {
	runOnceMethod,
} from '../lib/index.ts';
import {OP} from './index.ts';
import type {Builder} from './Builder.ts';
import type {Interpreter} from './Interpreter.ts';



/**
 * A node in a control-flow graph (CFG).
 * Also known as a “block” (but not the same as a “statement block”).
 */
export class CfgNode {
	readonly #instructions: OP.Instruction[] = [];

	#terminator?: OP.Terminator;

	public constructor(public readonly label: string) {}

	public get instructions(): OP.Instruction[] {
		return this.#instructions.slice();
	}

	public get terminator(): OP.Terminator | undefined {
		return this.#terminator;
	}

	public toString(): string {
		return [
			`"${this.label}":`,
			...this.#instructions.map((instr) => instr.toString()),
			this.#terminator?.toString() ?? '',
		].filter((s) => !!s).join('\n\t');
	}

	public pushInstruction(instr: OP.Instruction): void {
		if (this.#terminator) {
			throw new Error('Unreachable instruction.');
		}
		this.#instructions.push(instr);
	}

	public terminate(term: OP.Terminator): void {
		assert.ok(!this.#terminator, 'Block should not already be terminated.');
		this.#terminator    = term;
		term.containerLabel = this.label;
	}

	@runOnceMethod
	public validate(builder: Builder): void {
		const code_visitor = new OP.OpcodeVisitorValidate(builder);

		xjs.Array.forEachAggregated(this.#instructions, (instr) => code_visitor.visit(instr));

		assert.ok(this.#terminator, 'Block should already be terminated.');
		return code_visitor.visit(this.#terminator);
	}

	public interpret(interp: Interpreter): void {
		const code_visitor = new OP.OpcodeVisitorInterpret(interp);
		this.#instructions.forEach((instr) => code_visitor.visit(instr));
		return code_visitor.visit(this.#terminator!);
	}
}
