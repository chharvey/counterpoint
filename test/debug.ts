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
Reflect.defineProperty(String.prototype, 'log', {
	value: function (): string {
		console.log(this);
		return this;
	},
});



declare module '../src/builder/Builder.ts' {
	interface Builder {
		inspect(cg: CodeGenerator): void;
	}
}
/** Logs builder/codegen output. */
Reflect.defineProperty(Builder.prototype, 'inspect', {
	value: function (cg: CodeGenerator): void {
		console.log(this.print());
		console.log(binaryen.emitText(this.codegen(cg)));
	},
});
