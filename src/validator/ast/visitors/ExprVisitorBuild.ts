import * as assert from 'node:assert';
import {
	type Builder,
	OP,
} from '../../../index.ts';
import {assert_instanceof} from '../../../lib/index.ts';
import {
	VALUE,
	TYPE,
	type CoreFuncName,
} from '../../../typer/index.ts';
import {
	CoreLibName,
	CORE_LIB_NAMES,
} from '../../../parser/index.ts';
import {
	type SymbolSchema,
	type SymbolSchemaVar,
	SymbolSchemaFunc,
	SymbolSchemaClass,
} from '../../index.ts';
import {Operator} from '../../Operator.ts';
import type {Functionlike} from '../Functionlike.ts';
import {Index} from '../Index-.ts';
import {Key} from '../Key.ts';
import {Capture} from '../Capture.ts';
import * as EXPR from '../expression/index.ts';
import * as STMT from '../statement/index.ts';
import {
	bothInts,
	bothNats,
	bothFloats,
} from './utils.ts';
import {memoizePerNode} from './decorators.ts';
import {AstNodeVisitorBuild} from './AstNodeVisitorBuild.ts';



export class ExprVisitorBuild extends EXPR.ExprVisitor<OP.Value> {
	#nodeVisitorBuild?: AstNodeVisitorBuild;


	public constructor() {
		super();
	}


	@memoizePerNode
	public override visitConstant(expr: EXPR.Constant): OP.Value {
		return new OP.Const(expr.interpreterValue);
	}

	@memoizePerNode
	public override visitTemplate(expr: EXPR.Template): OP.Value {
		return new OP.Template(expr.children.map((c) => {
			const build: OP.ValueTac = this.visit(c).asTac(expr.builder);
			return c.type!.isSubtypeOf(TYPE.STR)
				? build
				: new OP.Unop(OP.OpCode.STR_FROM, build, TYPE.STR).asTac(expr.builder);
		}));
	}

	@memoizePerNode
	public override visitVariable(expr: EXPR.Variable): OP.Value {
		const symbol = expr.validator.getSymbol(expr.id) as SymbolSchemaVar | SymbolSchemaClass; // `this.visitCall` never calls this method, so it will never be a `SymbolSchemaFunc`

		if (symbol instanceof SymbolSchemaFunc) {
			return new OP.NoValue(); // not used in `this.visitCall`
		}
		if (symbol instanceof SymbolSchemaClass && CORE_LIB_NAMES.includes(symbol.source as CoreLibName)) {
			return new OP.Get(OP.VarScope.GLOBAL, symbol);
		}

		let builder: Builder = expr.builder;
		if (expr.parent instanceof Capture) {
			builder = (expr.parent.parent as Functionlike).parent!.builder;
		}

		const local_idx: number | undefined = builder.locals  .entries().toArray().toReversed().find(([_, schema])   => schema === symbol)?.[0];
		const param_idx: number | undefined = builder.params  .entries().toArray().toReversed().find(([_, schema])   => schema === symbol)?.[0];
		const capt_idx:  number | undefined = builder.captures.entries().toArray().toReversed().find(([_, [schema]]) => schema === symbol)?.[0];

		return (
			local_idx !== undefined ? new OP.Get(OP.VarScope.LOCAL, symbol) :
			param_idx !== undefined ? new OP.Get(OP.VarScope.PARAM, symbol, BigInt(param_idx)) :
			capt_idx  !== undefined ? new OP.Get(OP.VarScope.CAPT,  symbol, BigInt(capt_idx)) :
			new OP.Get(OP.VarScope.GLOBAL, symbol)
		);
	}

	@memoizePerNode
	public override visitTuple(expr: EXPR.Tuple): OP.Value {
		return new OP.CollectionLinearNew(OP.TypeName.TUPLE, expr.children.map((c) => this.visit(c).asTac(expr.builder)), expr.type!);
	}

	@memoizePerNode
	public override visitRecord(expr: EXPR.Record): OP.Value {
		return new OP.RecordNew(new Map(expr.children.map((c) => ([
			c.key.id,
			this.visit(c.val).asTac(expr.builder),
		]))), expr.type as TYPE.Record);
	}

	@memoizePerNode
	public override visitList(expr: EXPR.List): OP.Value {
		return new OP.CollectionLinearNew(OP.TypeName.LIST, expr.children.map((c) => this.visit(c).asTac(expr.builder)), expr.type!);
	}

	@memoizePerNode
	public override visitDict(expr: EXPR.Dict): OP.Value {
		return new OP.DictNew(new Map(expr.children.map((c) => [
			c.key.id,
			this.visit(c.val).asTac(expr.builder),
		])), expr.type as TYPE.Dict);
	}

	@memoizePerNode
	public override visitSet(expr: EXPR.Set): OP.Value {
		return new OP.CollectionLinearNew(OP.TypeName.SET, expr.children.map((c) => this.visit(c).asTac(expr.builder)), expr.type!);
	}

	@memoizePerNode
	public override visitMap(expr: EXPR.Map): OP.Value {
		return new OP.MapNew(new Map(expr.children.map((c) => [
			this.visit(c.antecedents[0]) .asTac(expr.builder),
			this.visit(c.consequent)     .asTac(expr.builder),
		])), expr.type as TYPE.Map);
	}

	@memoizePerNode
	public override visitExprBlock(expr: EXPR.ExpressionBlock): OP.Value {
		this.#nodeVisitorBuild ??= new AstNodeVisitorBuild();
		expr.block.children.slice(0, -1).forEach((stmt) => this.#nodeVisitorBuild!.visit(stmt));
		const last_stmt: STMT.Statement = expr.block.children.at(-1)!;
		if (last_stmt instanceof STMT.StatementExpression && last_stmt.expr) {
			return this.visit(last_stmt.expr);
		} else {
			this.#nodeVisitorBuild.visit(last_stmt);
			return new OP.NoValue(true);
		}
	}

	@memoizePerNode
	public override visitAccess(expr: EXPR.Access): OP.Value {
		const typ:        TYPE.Type   = expr.type!;
		const base_value: OP.ValueTac = this.visit(expr.base).asTac(expr.builder);

		switch (expr.kind) {
			case Operator.DOT: {
				return this.#buildUnwrappedGet(expr, base_value, typ);
			}
			case Operator.DOT_MAYBE: {
				assert_instanceof(typ, TYPE.Maybe);
				return OP.conditional_expression(
					expr.builder,
					typ,
					() => new OP.Unop(OP.OpCode.NONE_IS, base_value, TYPE.BOOL),
					() => new OP.MaybeNew(typ.typearg),
					() => new OP.MaybeNew(typ.typearg, this.#buildUnwrappedGet(
						expr,
						// TODO: `base_value.type` should always be `Maybe` once expression access is removed. put the assertion underneath `typ`
						base_value.type instanceof TYPE.Maybe ? new OP.Unop(OP.OpCode.MAYBE_UNWRAP, base_value, base_value.type.typearg).asTac(expr.builder) : base_value,
						typ.typearg,
					).asTac(expr.builder)),
				);
			}
			case Operator.DOT_RESULT: {
				assert_instanceof(typ,             TYPE.Result);
				assert_instanceof(base_value.type, TYPE.Result);
				return OP.conditional_expression(
					expr.builder,
					typ,
					() => new OP.Unop(OP.OpCode.FAIL_IS, base_value, TYPE.BOOL),
					() => new OP.ResultNew(false, typ.typeargSuccess, typ.typeargFailure, new OP.Unop(OP.OpCode.RESULT_EXTRACT, base_value, (base_value.type as TYPE.Result).typeargFailure).asTac(expr.builder)),
					() => new OP.ResultNew(true,  typ.typeargSuccess, typ.typeargFailure, this.#buildUnwrappedGet(
						expr,
						new OP.Unop(OP.OpCode.RESULT_UNWRAP, base_value, (base_value.type as TYPE.Result).typeargSuccess).asTac(expr.builder),
						typ.typeargSuccess,
					).asTac(expr.builder)),
				);
			}
		}
	}

	@memoizePerNode
	public override visitCall(expr: EXPR.Call): OP.Value {
		/*
		 * Note: Eventually, calls will be dynamic; all we’d need to return is a new `OP.Call` object.
		 * But until we get functions and classes, statically build the function calls.
		 */
		switch (expr.base.source) {
			case '\'List#get\'':
			case '\'Dict#get\'':
			case '\'Set#has\'':
			case '\'Map#get\'': {
				if (expr.base.source === '\'Set#has\'') {
					return new OP.CollectionDynamicGet(
						OP.TypeName.SET,
						this.visit(expr.exprargsPosit[0]).asTac(expr.builder),
						this.visit(expr.exprargsPosit[1]).asTac(expr.builder),
						expr.type!,
					);
				} else {
					const op_get = new OP.CollectionDynamicGet(
						new Map<CoreFuncName, OP.CollectionDynamicName>([
							['\'List#get\'', OP.TypeName.LIST],
							['\'Dict#get\'', OP.TypeName.DICT],
							['\'Map#get\'',  OP.TypeName.MAP],
						]).get(expr.base.source)!,
						this.visit(expr.exprargsPosit[0]).asTac(expr.builder),
						this.visit(expr.exprargsPosit[1]).asTac(expr.builder),
						(expr.type! as TYPE.Maybe).typearg,
					);
					/*
						NOTE: this is a band-aid. all it does is wrap the op in a Maybe,
						not check for presence of the index. if the op throws, it’s not caught.
						What we *should* do is check if list has the index, and if it does, wrap the value in a Some, otherwise return a None.
						But we’d need a new Opcode for that (e.g. `ListHas`), which we’re not making.
						This will all eventually be lowered to codegen anyway, so the band-aid will hold until then.
					*/
					return new OP.MaybeNew(op_get.type, op_get.asTac(expr.builder));
				}
			}
			case '\'List#set\'':
			case '\'Dict#set\'':
			case '\'Set#put\'':
			case '\'Set#delete\'':
			case '\'Map#set\'': {
				expr.builder.pushInstruction(new OP.CollectionDynamicSet(
					new Map<CoreFuncName, OP.CollectionDynamicName>([
						['\'List#set\'',   OP.TypeName.LIST],
						['\'Dict#set\'',   OP.TypeName.DICT],
						['\'Set#put\'',    OP.TypeName.SET],
						['\'Set#delete\'', OP.TypeName.SET],
						['\'Map#set\'',    OP.TypeName.MAP],
					]).get(expr.base.source)!,
					this.visit(expr.exprargsPosit[0]).asTac(expr.builder),
					this.visit(expr.exprargsPosit[1]).asTac(expr.builder),
					(
						expr.base.source === '\'Set#put\''    ? new OP.Const(VALUE.TRUE) :
						expr.base.source === '\'Set#delete\'' ? new OP.Const(VALUE.FALSE) :
						this.visit(expr.exprargsPosit[2]).asTac(expr.builder)
					),
				));
				return new OP.Const(VALUE.NULL); // TODO: return `new OP.NOOP()`
			}
			case CoreLibName.BOOLEAN:
			case CoreLibName.INTEGER:
			case CoreLibName.NATURAL:
			case CoreLibName.FLOAT:
			case CoreLibName.STRING: {
				return new OP.Unop(new Map<CoreLibName, OP.OpCodeUn>([
					[CoreLibName.BOOLEAN, OP.OpCode.BOOL_FROM],
					[CoreLibName.INTEGER, OP.OpCode.INT_FROM],
					[CoreLibName.NATURAL, OP.OpCode.NAT_FROM],
					[CoreLibName.FLOAT,   OP.OpCode.FLOAT_FROM],
					[CoreLibName.STRING,  OP.OpCode.STR_FROM],
				]).get(expr.base.source)!, this.visit(expr.exprargsPosit[0]).asTac(expr.builder), expr.type!);
			}
			case CoreLibName.LIST:
			case CoreLibName.DICT:
			case CoreLibName.SET:
			case CoreLibName.MAP: {
				const [name, ctor] = new Map<CoreLibName, [OP.CollectionDynamicName, () => OP.Value]>([
					[CoreLibName.LIST, [OP.TypeName.LIST, () => new OP.CollectionLinearNew(OP.TypeName.LIST, [], expr.type!)]],
					[CoreLibName.SET,  [OP.TypeName.SET,  () => new OP.CollectionLinearNew(OP.TypeName.SET,  [], expr.type!)]],
					[CoreLibName.DICT, [OP.TypeName.DICT, () => new OP.DictNew (new Map(), expr.type as TYPE.Dict)]],
					[CoreLibName.MAP,  [OP.TypeName.MAP,  () => new OP.MapNew  (new Map(), expr.type as TYPE.Map)]],
				]).get(expr.base.source)!;
				const new_obj: OP.Value = ctor();
				if (!expr.exprargsPosit.length) {
					return new_obj;
				}
				const dest: OP.ValueTac = new_obj.asTac(expr.builder);
				expr.builder.pushInstruction(new OP.CollectionDynamicCopy(name, dest, this.visit(expr.exprargsPosit[0]).asTac(expr.builder)));
				return dest;
			}
			case CoreLibName.EXCEPTION: {
				return new OP.ExcpNew(
					this.visit(expr.exprargsPosit[0]).asTac(expr.builder),
					expr.exprargsPosit[1] ? this.visit(expr.exprargsPosit[1]).asTac(expr.builder) : undefined,
				);
			}
			case CoreLibName.NONE:
			case CoreLibName.SOME: {
				return new OP.MaybeNew(expr.typeargsPosit[0].typevalue, expr.exprargsPosit[0] ? this.visit(expr.exprargsPosit[0]).asTac(expr.builder) : undefined);
			}
			case CoreLibName.FAIL:
			case CoreLibName.OK: {
				return new OP.ResultNew(
					expr.base.source === CoreLibName.OK,
					expr.typeargsPosit[0].typevalue,
					expr.typeargsPosit[1]?.typevalue ?? TYPE.EXCP,
					this.visit(expr.exprargsPosit[0]).asTac(expr.builder),
				);
			}
		}

		const symbol: SymbolSchema | undefined = expr.base instanceof EXPR.Variable ? expr.validator.getSymbol(expr.base.id) : undefined;

		// evaluates the args in source order before sending them to the call
		const argsPosit: readonly OP.ValueTac[]           = expr.exprargsPosit.map((arg) => this.visit(arg).asTac(expr.builder));
		const argsNamed: ReadonlyMap<bigint, OP.ValueTac> = new Map(expr.exprargsNamed.map(({key, val}) => [key.id, this.visit(val).asTac(expr.builder)]));

		return new OP.Call(
			symbol instanceof SymbolSchemaFunc
				? new OP.Get(OP.VarScope.GLOBAL, expr.builder.getFunc(symbol.id, expr.overloadMatch!)!)
				: this.visit(expr.base).asTac(expr.builder),
			symbol instanceof SymbolSchemaFunc ? [
				...expr.overloadMatch!.typeargParamsPosit.typeargs          .map((_, i)  => argsPosit.at(i)),
				...expr.overloadMatch!.typeargParamsNamed.typeargs.entries().map(([idx]) => argsNamed.get(idx)),
			] : [
				...argsPosit,
				...argsNamed.values(),
			],
			expr.type,
		);
	}

	@memoizePerNode
	public override visitClaim(expr: EXPR.Claim): OP.Value {
		return this.visit(expr.operand);
	}

	@memoizePerNode
	public override visitOperationUnary(expr: EXPR.OperationUnary): OP.Value {
		return new OP.Unop(new Map<Operator, OP.OpCodeUn>([
			[Operator.UN_MAYBE,  OP.OpCode.MAYBE_UNWRAP],
			[Operator.UN_RESULT, OP.OpCode.RESULT_UNWRAP],
			[Operator.NOT,       OP.OpCode.NOT],
			[Operator.EMP,       OP.OpCode.EMP],
			[Operator.NEG,       OP.OpCode.NEG],
		]).get(expr.operator)!, this.visit(expr.operand).asTac(expr.builder), expr.type!);
	}

	@memoizePerNode
	public override visitOperationBinaryCast(expr: EXPR.OperationBinaryCast): OP.Value {
		const [v0, v1] = [this.visit(expr.operand0).asTac(expr.builder), this.visit(expr.operand1).asTac(expr.builder)];
		const is_instance = (): OP.Value => new OP.Binop(OP.OpCode.IS, v0, v1, TYPE.BOOL);
		switch (expr.operator) {
			case Operator.IS: {
				return is_instance();
			}
			case Operator.CAST: {
				return OP.conditional_expression(
					expr.builder,
					expr.type!.union(v0.type!), // allow invalid type-casting; in that case condition will be false anyway
					is_instance,
					() => v0,
					() => new OP.NoValue(),
				);
			}
			case Operator.CAST_MAYBE: {
				const expr_type = expr.type as TYPE.Maybe;
				return OP.conditional_expression(
					expr.builder,
					expr_type,
					is_instance,
					() => new OP.MaybeNew(expr_type.typearg, v0),
					() => new OP.MaybeNew(expr_type.typearg),
				);
			}
		}
	}

	@memoizePerNode
	public override visitOperationBinaryArithmetic(expr: EXPR.OperationBinaryArithmetic): OP.Value {
		const typ: TYPE.Type = expr.type!;
		const [t0, t1] = [expr.operand0.type!,                           expr.operand1.type!];
		const [v0, v1] = [this.visit(expr.operand0).asTac(expr.builder), this.visit(expr.operand1).asTac(expr.builder)];
		return (
			bothInts(t0, t1) ? new OP.Binop(new Map<Operator, OP.OpCodeBin>([
				[Operator.EXP, OP.OpCode.INT_EXP],
				[Operator.MUL, OP.OpCode.INT_MUL],
				[Operator.DIV, OP.OpCode.INT_DIV],
				[Operator.ADD, OP.OpCode.INT_ADD],
				[Operator.SUB, OP.OpCode.INT_SUB],
			]).get(expr.operator)!, v0, v1, typ) :
			bothNats(t0, t1) ? new OP.Binop(new Map<Operator, OP.OpCodeBin>([
				[Operator.EXP, OP.OpCode.NAT_EXP],
				[Operator.MUL, OP.OpCode.NAT_MUL],
				[Operator.DIV, OP.OpCode.NAT_DIV],
				[Operator.ADD, OP.OpCode.NAT_ADD],
				[Operator.SUB, OP.OpCode.NAT_SUB],
			]).get(expr.operator)!, v0, v1, typ) :
			(assert.ok(bothFloats(t0, t1)), new OP.Binop(new Map<Operator, OP.OpCodeBin>([
				[Operator.EXP, OP.OpCode.FLOAT_EXP],
				[Operator.MUL, OP.OpCode.FLOAT_MUL],
				[Operator.DIV, OP.OpCode.FLOAT_DIV],
				[Operator.ADD, OP.OpCode.FLOAT_ADD],
				[Operator.SUB, OP.OpCode.FLOAT_SUB],
			]).get(expr.operator)!, v0, v1, typ))
		);
	}

	@memoizePerNode
	public override visitOperationBinaryComparative(expr: EXPR.OperationBinaryComparative): OP.Value {
		return new OP.Binop(new Map<Operator, OP.OpCodeBin>([
			[Operator.LT, OP.OpCode.LT],
			[Operator.GT, OP.OpCode.GT],
			[Operator.LE, OP.OpCode.LE],
			[Operator.GE, OP.OpCode.GE],
		]).get(expr.operator)!, this.visit(expr.operand0).asTac(expr.builder), this.visit(expr.operand1).asTac(expr.builder), expr.type!);
	}

	@memoizePerNode
	public override visitOperationBinaryEquality(expr: EXPR.OperationBinaryEquality): OP.Value {
		return new OP.Binop(new Map<Operator, OP.OpCodeBin>([
			[Operator.ID, OP.OpCode.ID],
			[Operator.EQ, OP.OpCode.EQ],
		]).get(expr.operator)!, this.visit(expr.operand0).asTac(expr.builder), this.visit(expr.operand1).asTac(expr.builder), expr.type!);
	}

	@memoizePerNode
	public override visitOperationBinaryLogical(expr: EXPR.OperationBinaryLogical): OP.Value {
		/*
		 * `‹v0› && ‹v1›` desugars to:
		 * ```
		 * val left = ‹v0›;
		 * if !!left then ‹v1› else left
		 * ```
		 *
		 * `‹v0› || ‹v1›` desugars to:
		 * ```
		 * val left = ‹v0›;
		 * if !!left then left else ‹v1›
		 * ```
		 */
		const left: OP.ValueTac = this.visit(expr.operand0).asTac(expr.builder);

		// Assume `Operator.AND` first, then switch if `Operator.OR`.
		let conseq = (): OP.Value => this.visit(expr.operand1);
		let altern = (): OP.Value => left;
		if (expr.operator === Operator.OR) {
			[conseq, altern] = [altern, conseq];
		}

		return OP.conditional_expression(
			expr.builder,
			expr.operand0.type!.union(expr.operand1.type!), // TODO: turn typeCheck optimization off and just use `expr.type` here
			() => new OP.Unop(OP.OpCode.BOOL_FROM, left, TYPE.BOOL),
			conseq,
			altern,
		);
	}

	@memoizePerNode
	public override visitOperationTernary(expr: EXPR.OperationTernary): OP.Value {
		return OP.conditional_expression(
			expr.builder,
			expr.operand1.type!.union(expr.operand2.type!), // TODO: turn typeCheck optimization off and just use `expr.type` here
			() => this.visit(expr.operand0),
			() => this.visit(expr.operand1),
			() => this.visit(expr.operand2),
		);
	}

	@memoizePerNode
	public override visitSwitch(expr: EXPR.Switch): OP.Value {
		if (!expr.cases.length) {
			expr.builder.pushInstruction(new OP.Drop(this.visit(expr.value)));
			return this.visit(expr.default_);
		}
		const expr_type:  TYPE.Type   = expr.type!;
		const expr_value: OP.ValueTac = this.visit(expr.value).asTac(expr.builder);
		return expr.cases.flatMap((kase) => {
			const consequent: () => OP.Value = () => this.visit(kase.consequent);
			return kase.antecedents.map((ant) => ({
				consequent,
				condition: () => new OP.Binop(OP.OpCode.ID, expr_value, this.visit(ant).asTac(expr.builder), TYPE.BOOL),
			}));
		}).reduceRight(
			(alternative, {condition, consequent}) => () => OP.conditional_expression(expr.builder, expr_type, condition, consequent, alternative),
			() => this.visit(expr.default_),
		)();
	}

	@memoizePerNode
	public override visitFunction(expr: EXPR.Function): OP.Value {
		new AstNodeVisitorBuild().visitFunctionlike(expr);
		return new OP.FuncNew(expr.type as TYPE.Function, '', expr.source.replaceAll(/\s+/g, ' '), expr.builder);
	}

	public override defaultVisit(_expr: EXPR.Expression): OP.Value {
		return new OP.NoValue();
	}

	#buildUnwrappedGet(access: EXPR.Access, base_val: OP.ValueTac, return_type: TYPE.Type): OP.Value {
		switch (true) {
			case access.accessor instanceof Index: {
				assert_instanceof(base_val.type, TYPE.Tuple);
				const index: bigint = access.accessor.index;
				if (access.isEntryOptional) {
					const get_type: TYPE.Type = (return_type as TYPE.Maybe).typearg;
					return OP.conditional_expression(
						access.builder,
						new TYPE.Maybe(get_type),
						() => new OP.TupleHas(base_val, index),
						() => new OP.MaybeNew(get_type, new OP.TupleGet(base_val, index, get_type).asTac(access.builder)),
						() => new OP.MaybeNew(get_type),
					);
				} else {
					return new OP.TupleGet(base_val, index, return_type);
				}
			}
			case access.accessor instanceof Key: {
				assert_instanceof(base_val.type, TYPE.Record);
				if (access.isEntryOptional) {
					const get_type: TYPE.Type = (return_type as TYPE.Maybe).typearg;
					return OP.conditional_expression(
						access.builder,
						new TYPE.Maybe(get_type),
						() => new OP.RecordHas(base_val, (access.accessor as Key).id),
						() => new OP.MaybeNew(get_type, new OP.RecordGet(base_val, (access.accessor as Key).id, get_type).asTac(access.builder)),
						() => new OP.MaybeNew(get_type),
					);
				} else {
					return new OP.RecordGet(base_val, access.accessor.id, return_type);
				}
			}
			default: {
				assert_instanceof(access.accessor, EXPR.Expression);
				const base_typename: OP.TypeName = OP.ast_type_name(base_val.type!);
				assert.ok([OP.TypeName.LIST, OP.TypeName.DICT, OP.TypeName.SET, OP.TypeName.MAP].includes(base_typename), 'Expected base to be a List, Dict, Set, or Map.');
				return new OP.CollectionDynamicGet(
					base_typename as OP.CollectionDynamicName,
					base_val,
					this.visit(access.accessor).asTac(access.builder),
					return_type,
				);
			}
		}
	}
}
