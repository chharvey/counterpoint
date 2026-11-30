import {Stack} from '../lib/index.ts';
import {SymbolSchema} from '../validator/index.ts';
import type {BuilderSymbol} from './index.ts';



/**
 * A static stack of variables across a program, mirroring global `$ENV` in the VM.
 * One Environment object is used for an entire program;
 * nested lexical scopes are not accounted for.
 */
export class Environment extends Stack<BuilderSymbol> {
	/**
	 * Returns the index of the given item (or one found by a predicate) in FIFO order
	 * (index 0 is the first item inserted).
	 *
	 * If a predicate is given, the stack is searched in LIFO order (top to bottom),
	 * but the index returned is still in FIFO order.
	 *
	 * If the item or a matching item cannot be found, returns `undefined`.
	 */
	private indexOf(arg0: BuilderSymbol | ((schema: BuilderSymbol) => boolean)): number | undefined {
		if (typeof arg0 === 'function') {
			// searches the stack in LIFO order
			const found: BuilderSymbol | undefined = this[Symbol.iterator]().find((sch) => arg0(sch));
			return found && this.indexOf(found);
		} else {
			// returns the FIFO-order index
			const idx: number = [...this.inspect()].indexOf(arg0);
			return idx < 0 ? undefined : idx;
		}
	}

	/** Calls {@link Environment#indexOf}, but throws if an item cannot be found. */
	public indexOfOrThrow(arg0: BuilderSymbol | ((schema: BuilderSymbol) => boolean)): number {
		const idx: number | undefined = this.indexOf(arg0);
		if (idx === undefined) {
			throw new ReferenceError(typeof arg0 === 'function'
				? 'Variable not found in environment stack.'
				: `Expected variable \`${arg0 instanceof SymbolSchema ? arg0.source : arg0.name}\` to be in environment stack.`);
		} else {
			return idx;
		}
	}
}
