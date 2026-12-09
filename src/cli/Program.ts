import * as fs from 'node:fs';
import * as path from 'node:path';
import * as binaryen from 'binaryen.ts';
import {memoizeMethod} from '../lib/index.ts';
import {
	type CplConfig,
	CONFIG_DEFAULT,
} from '../core/index.ts';
import {AST} from '../validator/index.ts';
import {
	type Builder,
	Interpreter,
} from '../builder/index.ts';
import {CodeGenerator} from '../code-generator/index.ts';



/** The Binaryen module that holds static types and functions, independent of any source program. */
export const WASM_MODULE = binaryen.parseText(
	await fs.promises.readFile(path.join(import.meta.dirname, '../../dist/vm/module.wat'), 'utf8'),
	(0
		| binaryen.Feature.NontrappingFPToInt
		| binaryen.Feature.SIMD128
		| binaryen.Feature.TailCall
		| binaryen.Feature.ReferenceTypes
		| binaryen.Feature.Multivalue
		| binaryen.Feature.GC
	),
);



export class Program {
	/** An AST goal produced by a Decorator. */
	readonly #astGoal: AST.Goal;

	/** The Binaryen module holding the generated code. */
	readonly #mod: binaryen.Module = new binaryen.Module();


	/**
	 * Construct a new Program object.
	 * @param source - the source text
	 * @param config - The configuration settings for an instance program.
	 */
	public constructor(source: string, config: CplConfig = CONFIG_DEFAULT) {
		this.#astGoal      = AST.Goal.fromSource(source, config);
		this.#mod.features = WASM_MODULE.features;
	}

	@memoizeMethod
	#build(): Builder {
		new AST.AstNodeVisitorRefCheck().visit(this.#astGoal);
		new AST.AstNodeVisitorTypeCheck().visit(this.#astGoal);
		new AST.AstNodeVisitorBuild().visit(this.#astGoal);
		return this.#astGoal.builder;
	}

	public interpret(): void {
		return this.#build().interpret(new Interpreter());
	}

	@memoizeMethod
	#precompile(): binaryen.Module {
		const cg = new CodeGenerator(this.#mod);
		this.setupMain(cg, this.#build().codegen(cg));
		return this.#mod;
	}

	/**
	 * Return the instructions to print to file.
	 * @return a readable text output in WAT format, to be compiled into WASM
	 */
	public print(): string {
		return this.#precompile().emitText();
	}

	/**
	 * Return a binary format of the program.
	 * @return a binary output in WASM format, which can be executed
	 */
	public compile(): Uint8Array {
		return this.#precompile().emitBinary();
	}

	/**
	 * Prepare the main function in this binaryen Module, then performs validation.
	 * The main function should contain generated code for a program.
	 * @param mod  a binaryen module to add the main function to
	 * @param body the body of the main function
	 */
	public setupMain(cg: CodeGenerator, body: binaryen.ExpressionRef /* void */): void {
		const extern_mod_name: string = 'wat';
		cg.vm.globalImportDataMap.forEach((data, export_name) => (
			this.#mod.imports.addGlobal(data.name, extern_mod_name, export_name, data.type, false)
		));
		[
			cg.vm.util     .funcImportDataMap,
			cg.vm.Vect     .funcImportDataMap,
			cg.vm.Property .funcImportDataMap,
			cg.vm.Case     .funcImportDataMap,
			cg.vm.Record   .funcImportDataMap,
			cg.vm.List     .funcImportDataMap,
			cg.vm.Dict     .funcImportDataMap,
			cg.vm.Map      .funcImportDataMap,
			cg.vm.Closure  .funcImportDataMap,
			cg.vm.Value    .funcImportDataMap,
			cg.vm.Object   .funcImportDataMap,
			cg.vm.Class    .funcImportDataMap,
			cg.vm.op       .funcImportDataMap,
		].forEach((datamap) => datamap.forEach((data, export_name) => (
			this.#mod.imports.addFunction(data.name, extern_mod_name, export_name, data.param, data.result)
		)));

		const fn_name: string = 'main';
		this.#mod.functions.add(
			fn_name,
			binaryen.Type.none,
			binaryen.Type.none,
			cg.getAllLocals().map((local) => local.type),
			body,
		);
		this.#mod.exports.addFunction(fn_name, fn_name);
		if (!this.#mod.validate()) {
			throw new Error('Invalid WebAssembly module in Program.');
		}
	}
}
