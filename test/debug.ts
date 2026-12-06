// Run this script to enable helpful debugging tools.
// WARNING: This script modifies prototypes. Only use it in tests, and don’t commit!



import * as binaryen from 'binaryen.ts';
import {
	Builder,
	type CodeGenerator,
} from '../src/index.ts';



declare global {
	interface String {
		log(): string;
	}
}
/**
 * Logs the string to console while returning it.
 * @example
 * "hello world".log();
 */
String.prototype.log = function (this: string): string {
	console.log(this);
	return this;
};



declare module '../src/builder/Builder.ts' {
	interface Builder {
		inspect(cg: CodeGenerator): this;
	}
}
/** Logs builder/codegen output. */
Builder.prototype.inspect = function (this: Builder, cg: CodeGenerator): typeof this {
	console.log(this.print());
	console.log(binaryen.emitText(this.codegen(cg)));
	return this;
};
