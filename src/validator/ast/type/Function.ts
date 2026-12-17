import {
	assert_instanceof,
	memoizeGetter,
} from '../../../lib/index.ts';
import {
	type CplConfig,
	CONFIG_DEFAULT,
} from '../../../core/index.ts';
import type {SyntaxNodeType} from '../../utils-private.ts';
import {Validator} from '../../Validator.ts';
import type {ItemType} from '../ItemType.ts';
import type {PropertyType} from '../PropertyType.ts';
import type {ParameterGeneric} from '../ParameterGeneric.ts';
import {Type} from './Type.ts';



class TypeFunction extends Type {
	public static override fromSource(src: string, config: CplConfig = CONFIG_DEFAULT): TypeFunction {
		const typ: Type = Type.fromSource(src, config);
		assert_instanceof(typ, TypeFunction);
		return typ;
	}


	public constructor(
		start_node: SyntaxNodeType<'type_function'>,
		public readonly paramsGeneric:   readonly ParameterGeneric[],
		public readonly paramPositTypes: readonly ItemType[],
		public readonly paramNamedTypes: readonly PropertyType[],
		public readonly returnType:      Type | null,
	) {
		super(start_node, {}, [...paramsGeneric, ...paramPositTypes, ...paramNamedTypes, ...(returnType ? [returnType] : [])]);
	}


	@memoizeGetter
	public override get validator(): Validator {
		/** Create a new empty lexical scope. */
		const v = new Validator(
			// @ts-expect-error --- configs not used anymore
			{},
		);
		this.parent?.validator.getAllSymbols().forEach((symb) => {
			// add all implicitly-captured symbols to the scope
			symb.persists && v.addSymbol(symb);
		});
		return v;
	}
}
export {TypeFunction as Function};
