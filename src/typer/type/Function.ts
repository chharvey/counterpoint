import {compare_nullish_values} from '../../lib/index.ts';
import {
	strictEqual,
	instanceOf,
	memoizeBinOp,
} from '../utils-private.ts';
import * as VALUE from '../value/index.ts';
import {
	subtypeLaws,
	type Type,
} from './Type.ts';
import {
	isObjectType,
	ReferenceType,
} from './ReferenceType.ts';
import {Tuple as TypeTuple} from './Tuple.ts';
import {Record as TypeRecord} from './Record.ts';



/**
 * Class for constructing a `Function` type.
 * @final
 */
class TypeFunction extends ReferenceType {
	/**
	 * Construct a new TypeFunction object.
	 * @param typeargParamsPosit the types of the positional parameters
	 * @param typeargParamsNamed the types of the named parameters
	 * @param typeargReturn      the return type; `null` means a void function
	 */
	public constructor(
		public readonly typeargParamsPosit: TypeTuple   = new TypeTuple(),
		public readonly typeargParamsNamed: TypeRecord  = new TypeRecord(),
		public readonly typeargReturn:      Type | null = null,
	) {
		super();
	}


	public get minArity(): bigint {
		return this.typeargParamsPosit.minCount + this.typeargParamsNamed.minCount;
	}

	public get maxArity(): bigint {
		return this.typeargParamsPosit.maxCount + this.typeargParamsNamed.maxCount;
	}


	public override toString(): string {
		const posit_params: string = this.typeargParamsPosit.maxCount > 1n
			? this.typeargParamsPosit.toString().slice(1, -1)
			: this.typeargParamsPosit.maxCount
				? this.typeargParamsPosit.toString().slice(1, -2)
				: '';
		const named_params: string = this.typeargParamsNamed.maxCount
			? this.typeargParamsNamed.toString().slice(1, -1)
			: '';
		return `\\(${[posit_params, named_params].filter((p) => !!p).join(', ')}) => ${this.typeargReturn ?? 'void'}`;
	}

	@instanceOf(() => VALUE.Function)
	public override includes(v: VALUE.Value): boolean {
		return v.toType().isSubtypeOf(this);
	}

	@strictEqual
	@memoizeBinOp()
	@subtypeLaws
	@isObjectType
	@instanceOf(() => TypeFunction)
	public override isSubtypeOf(t: Type): boolean {
		// Contravariance for parameter types: `A >: B --> \(A) => R <: \(B) => R`.
		// Covariance     for return type:     `A <: B --> \(P) => A <: \(P) => B`.
		const this_return: Type | null = this.typeargReturn;
		const that_return: Type | null = (t as TypeFunction).typeargReturn;
		return (
			(t as TypeFunction).isMoreSpecificThan(this) &&
			compare_nullish_values<Type>(this_return, that_return, (a, b) => a.isSubtypeOf(b))
		);
	}

	public override mutableOf(): this {
		return this;
	}

	/**
	 * A function type F1 is “more specific than” another function type F2 iff:
	 * for every parameter entry `p2` in `F2`, there exists a corresponsding parameter entry `p1` in `F1`
	 * such that `p1.type.isSubtypeOf(p2.type)`.
	 * This is used when validating and dispatching function overloads.
	 * @param t the function type to check
	 * @return  true if this is “more specific than” the argument
	 */
	@strictEqual
	@memoizeBinOp()
	public isMoreSpecificThan(t: TypeFunction): boolean {
		return (
			this.typeargParamsPosit.isSubtypeOf(t.typeargParamsPosit) &&
			this.typeargParamsNamed.isSubtypeOf(t.typeargParamsNamed)
		);
	}
}
export {TypeFunction as Function};
