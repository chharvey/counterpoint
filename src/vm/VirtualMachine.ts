import * as fs from 'node:fs';
import * as path from 'node:path';
import * as binaryen from 'binaryen.ts';
import {utils} from './ad-hoc/utils.ts';
import {Vect} from './classes/Vect.ts';
import {Property} from './classes/Property.ts';
import {Case} from './classes/Case.ts';
import {Record as VmRecord} from './classes/Record.ts';
import {List} from './classes/List.ts';
import {Dict} from './classes/Dict.ts';
import {Map as VmMap} from './classes/Map.ts';
import {Value} from './classes/Value.ts';
import {Object as VmObject} from './classes/Object.ts';
import {Class as VmClass} from './classes/Class.ts';
import {ops} from './ad-hoc/ops.ts';



type TypeKey = (
	| 'Property'
	| 'Case'
	| 'String'
	| 'Tuple'
	| 'Record'
	| 'Params'
	| 'ListArray'
	| 'DictArray'
	| 'MapArray'
	| 'Signature'
	| 'List'
	| 'Dict'
	| 'Map'
	| 'Closure'
	| 'Value'
	| 'Data'
	| 'Object'
	| 'Class'
	| 'CplPrimitive'
	| 'CplString'
	| 'CplTuple'
	| 'CplRecord'
	| 'CplList'
	| 'CplDict'
	| 'CplMap'
	| 'CplFunction'
	| 'Exception'
	| 'Maybe'
	| 'Result'
);



type HeaptypeRegistry = Readonly<Record<TypeKey, binaryen.HeapType>>;
type ReftypeRegistry  = Readonly<Record<TypeKey, binaryen.Type>>;

type ReftypeNullRegistry = Readonly<Record<TypeKey & ('Property' | 'Case' | 'Tuple' | 'Params' | 'Value' | 'Class' | 'Exception'), binaryen.Type>>;



/**
 * Create a new struct field for a `TypeBuilder`.
 * @param type_        the field type
 * @param mutable    Can the field be reassigned? @default `false`
 * @param packedType whether the type is packed   @default `binaryen.PackedType.notPacked`
 */
function make_struct_field(
	type_:      binaryen.Type,
	mutable:    boolean = false,
	packedType: binaryen.PackedType = binaryen.PackedType.notPacked,
): {
	type:       binaryen.Type,
	mutable:    boolean,
	packedType: binaryen.PackedType,
} {
	return {
		mutable,
		packedType,
		type: type_,
	};
}



const WASM_MODULE = binaryen.parseText(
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

/**
 * An object of registries for all the common types.
 * We’ve defined these in a static `types.wat` file,
 * but there’s currently no way to access them dynamically with Binaryen,
 * so we repeat them here.
 */
const TYPES: {
	readonly heaptypeRegistry:    HeaptypeRegistry,
	readonly reftypeRegistry:     ReftypeRegistry,
	readonly reftypeNullRegistry: ReftypeNullRegistry,
} = (() => {
	const tb = new binaryen.TypeBuilder();

	const i_property:      number = tb.getSize(); tb.grow(1);
	const i_case:          number = tb.getSize(); tb.grow(1);
	const i_string:        number = tb.getSize(); tb.grow(1);
	const i_tuple:         number = tb.getSize(); tb.grow(1);
	const i_record:        number = tb.getSize(); tb.grow(1);
	const i_params:        number = tb.getSize(); tb.grow(1);
	const i_list_array:    number = tb.getSize(); tb.grow(1);
	const i_dict_array:    number = tb.getSize(); tb.grow(1);
	const i_map_array:     number = tb.getSize(); tb.grow(1);
	const i_signature:     number = tb.getSize(); tb.grow(1);
	const i_list:          number = tb.getSize(); tb.grow(1);
	const i_dict:          number = tb.getSize(); tb.grow(1);
	const i_map:           number = tb.getSize(); tb.grow(1);
	const i_closure:       number = tb.getSize(); tb.grow(1);
	const i_value:         number = tb.getSize(); tb.grow(1);
	const i_data:          number = tb.getSize(); tb.grow(1);
	const i_object:        number = tb.getSize(); tb.grow(1);
	const i_class:         number = tb.getSize(); tb.grow(1);
	const i_cpl_primitive: number = tb.getSize(); tb.grow(1);
	const i_cpl_string:    number = tb.getSize(); tb.grow(1);
	const i_cpl_tuple:     number = tb.getSize(); tb.grow(1);
	const i_cpl_record:    number = tb.getSize(); tb.grow(1);
	const i_cpl_list:      number = tb.getSize(); tb.grow(1);
	const i_cpl_dict:      number = tb.getSize(); tb.grow(1);
	const i_cpl_map:       number = tb.getSize(); tb.grow(1);
	const i_cpl_function:  number = tb.getSize(); tb.grow(1);
	const i_exception:     number = tb.getSize(); tb.grow(1);
	const i_maybe:         number = tb.getSize(); tb.grow(1);
	const i_result:        number = tb.getSize(); tb.grow(1);

	/* (type $Property ...) */
	tb.setStructType(i_property, [
		/* $key */ make_struct_field(binaryen.Type.i64),
		/* $val */ make_struct_field(tb.getTempRefType(tb.getTempHeapType(i_value), false)),
	]);

	/* (type $Case ...) */
	tb.setStructType(i_case, [
		/* $ant */ make_struct_field(tb.getTempRefType(tb.getTempHeapType(i_value), false)),
		/* $con */ make_struct_field(tb.getTempRefType(tb.getTempHeapType(i_value), false)),
	]);

	/* (type $String ...) */
	tb.setArrayType(
		i_string,
		binaryen.Type.i32,
		binaryen.PackedType.i8,
		true,
	);

	/* (type $Tuple ...) */
	tb.setArrayType(
		i_tuple,
		tb.getTempRefType(tb.getTempHeapType(i_value), false),
		binaryen.PackedType.notPacked,
		false,
	);

	/* (type $Record ...) */
	tb.setArrayType(
		i_record,
		tb.getTempRefType(tb.getTempHeapType(i_property), false),
		binaryen.PackedType.notPacked,
		false,
	);

	/* (type $Params ...) */
	tb.setArrayType(
		i_params,
		tb.getTempRefType(tb.getTempHeapType(i_value), false),
		binaryen.PackedType.notPacked,
		true,
	);

	/* (type $ListArray ...) */
	tb.setArrayType(
		i_list_array,
		tb.getTempRefType(tb.getTempHeapType(i_value), true),
		binaryen.PackedType.notPacked,
		true,
	);

	/* (type $DictArray ...) */
	tb.setArrayType(
		i_dict_array,
		tb.getTempRefType(tb.getTempHeapType(i_property), true),
		binaryen.PackedType.notPacked,
		true,
	);

	/* (type $MapArray ...) */
	tb.setArrayType(
		i_map_array,
		tb.getTempRefType(tb.getTempHeapType(i_case), true),
		binaryen.PackedType.notPacked,
		true,
	);

	/* (type $Signature ...) */
	tb.setSignatureType(
		i_signature,
		binaryen.createType([
			/* $captures */ tb.getTempRefType(tb.getTempHeapType(i_tuple),  true),
			/* $params */   tb.getTempRefType(tb.getTempHeapType(i_params), true),
		]),
		binaryen.createType([
			tb.getTempRefType(tb.getTempHeapType(i_value),     true),
			tb.getTempRefType(tb.getTempHeapType(i_exception), true),
		]),
	);

	/* (type $List ...) */
	tb.setStructType(i_list, [
		/* $size */  make_struct_field(binaryen.Type.i32, true),
		/* $array */ make_struct_field(tb.getTempRefType(tb.getTempHeapType(i_list_array), false), true),
	]);

	/* (type $Dict ...) */
	tb.setStructType(i_dict, [
		/* $size */  make_struct_field(binaryen.Type.i32, true),
		/* $array */ make_struct_field(tb.getTempRefType(tb.getTempHeapType(i_dict_array), false), true),
	]);

	/* (type $Map ...) */
	tb.setStructType(i_map, [
		/* $size */  make_struct_field(binaryen.Type.i32, true),
		/* $array */ make_struct_field(tb.getTempRefType(tb.getTempHeapType(i_map_array), false), true),
	]);

	/* (type $Closure ...) */
	tb.setStructType(i_closure, [
		/* $arity */    make_struct_field(binaryen.Type.i32),
		/* $captures */ make_struct_field(tb.getTempRefType(tb.getTempHeapType(i_tuple),     true)),
		/* $func */     make_struct_field(tb.getTempRefType(tb.getTempHeapType(i_signature), false)),
	]);

	/** The fields of the `$Value` struct type. */
	const fields_value = [
		/* $class */  make_struct_field(tb.getTempRefType(tb.getTempHeapType(i_class), true)),
		/* $fields */ make_struct_field(tb.getTempRefType(tb.getTempHeapType(i_dict),  true)),
	];

	/* (type $Value ...) */
	tb.setStructType(i_value, fields_value);
	tb.setOpen(i_value);

	/** The fields of the `$Data` struct type. */
	const fields_data = [
		...fields_value,
	];

	/* (type $Data ...) */
	tb.setStructType(i_data, fields_data);
	tb.setSubType(i_data, tb.getTempHeapType(i_value));
	tb.setOpen(i_data);

	/** The fields of the `$Object` struct type. */
	const fields_object = [
		...fields_value,
		/* $id */ make_struct_field(binaryen.Type.i64),
	];

	/* (type $Object ...) */
	tb.setStructType(i_object, fields_object);
	tb.setSubType(i_object, tb.getTempHeapType(i_value));
	tb.setOpen(i_object);

	/* (type $Class ...) */
	tb.setStructType(i_class, [
		...fields_object,
	]);
	tb.setSubType(i_class, tb.getTempHeapType(i_object));

	/* (type $Cpl-Primitive ...) */
	tb.setStructType(i_cpl_primitive, [
		...fields_data,
		/* $bits */ make_struct_field(binaryen.Type.v128),
	]);
	tb.setSubType(i_cpl_primitive, tb.getTempHeapType(i_data));

	/* (type $Cpl-String ...) */
	tb.setStructType(i_cpl_string, [
		...fields_data,
		/* $string */ make_struct_field(tb.getTempRefType(tb.getTempHeapType(i_string), false)),
	]);
	tb.setSubType(i_cpl_string, tb.getTempHeapType(i_data));

	/* (type $Cpl-Tuple ...) */
	tb.setStructType(i_cpl_tuple, [
		...fields_data,
		/* $tuple */ make_struct_field(tb.getTempRefType(tb.getTempHeapType(i_tuple), false)),
	]);
	tb.setSubType(i_cpl_tuple, tb.getTempHeapType(i_data));

	/* (type $Cpl-Record ...) */
	tb.setStructType(i_cpl_record, [
		...fields_data,
		/* $record */ make_struct_field(tb.getTempRefType(tb.getTempHeapType(i_record), false)),
	]);
	tb.setSubType(i_cpl_record, tb.getTempHeapType(i_data));

	/* (type $Cpl-List ...) */
	tb.setStructType(i_cpl_list, [
		...fields_object,
		/* $list */ make_struct_field(tb.getTempRefType(tb.getTempHeapType(i_list), false)),
	]);
	tb.setSubType(i_cpl_list, tb.getTempHeapType(i_object));

	/* (type $Cpl-Dict ...) */
	tb.setStructType(i_cpl_dict, [
		...fields_object,
		/* $dict */ make_struct_field(tb.getTempRefType(tb.getTempHeapType(i_dict), false)),
	]);
	tb.setSubType(i_cpl_dict, tb.getTempHeapType(i_object));

	/* (type $Cpl-Map ...) */
	tb.setStructType(i_cpl_map, [
		...fields_object,
		/* $map */ make_struct_field(tb.getTempRefType(tb.getTempHeapType(i_map), false)),
	]);
	tb.setSubType(i_cpl_map, tb.getTempHeapType(i_object));

	/* (type $Cpl-Function ...) */
	tb.setStructType(i_cpl_function, [
		...fields_object,
		/* $closure */ make_struct_field(tb.getTempRefType(tb.getTempHeapType(i_closure), false)),
	]);
	tb.setSubType(i_cpl_function, tb.getTempHeapType(i_object));

	/* (type $Exception ...) */
	tb.setStructType(i_exception, [
		...fields_object,
		/* $message */ make_struct_field(tb.getTempRefType(tb.getTempHeapType(i_cpl_string), false)),
		/* $cause */   make_struct_field(tb.getTempRefType(tb.getTempHeapType(i_exception),  true)),
	]);
	tb.setSubType(i_exception, tb.getTempHeapType(i_object));

	/* (type $Maybe ...) */
	tb.setStructType(i_maybe, [
		...fields_object,
		/* $value */ make_struct_field(tb.getTempRefType(tb.getTempHeapType(i_value), true)),
	]);
	tb.setSubType(i_maybe, tb.getTempHeapType(i_object));

	/* (type $Result ...) */
	tb.setStructType(i_result, [
		...fields_object,
		/* $value */  make_struct_field(tb.getTempRefType(tb.getTempHeapType(i_value),     true)),
		/* $reason */ make_struct_field(tb.getTempRefType(tb.getTempHeapType(i_exception), true)),
	]);
	tb.setSubType(i_result, tb.getTempHeapType(i_object));

	tb.createRecGroup(0, tb.getSize());
	const heaptypes: readonly binaryen.HeapType[] = tb.buildAndDispose();

	return {
		heaptypeRegistry: {
			Property:     heaptypes[i_property],
			Case:         heaptypes[i_case],
			String:       heaptypes[i_string],
			Tuple:        heaptypes[i_tuple],
			Record:       heaptypes[i_record],
			Params:       heaptypes[i_params],
			ListArray:    heaptypes[i_list_array],
			DictArray:    heaptypes[i_dict_array],
			MapArray:     heaptypes[i_map_array],
			Signature:    heaptypes[i_signature],
			List:         heaptypes[i_list],
			Dict:         heaptypes[i_dict],
			Map:          heaptypes[i_map],
			Closure:      heaptypes[i_closure],
			Value:        heaptypes[i_value],
			Data:         heaptypes[i_data],
			Object:       heaptypes[i_object],
			Class:        heaptypes[i_class],
			CplPrimitive: heaptypes[i_cpl_primitive],
			CplString:    heaptypes[i_cpl_string],
			CplTuple:     heaptypes[i_cpl_tuple],
			CplRecord:    heaptypes[i_cpl_record],
			CplList:      heaptypes[i_cpl_list],
			CplDict:      heaptypes[i_cpl_dict],
			CplMap:       heaptypes[i_cpl_map],
			CplFunction:  heaptypes[i_cpl_function],
			Exception:    heaptypes[i_exception],
			Maybe:        heaptypes[i_maybe],
			Result:       heaptypes[i_result],
		},

		reftypeRegistry: {
			Property:     binaryen.getTypeFromHeapType(heaptypes[i_property],      false),
			Case:         binaryen.getTypeFromHeapType(heaptypes[i_case],          false),
			String:       binaryen.getTypeFromHeapType(heaptypes[i_string],        false),
			Tuple:        binaryen.getTypeFromHeapType(heaptypes[i_tuple],         false),
			Record:       binaryen.getTypeFromHeapType(heaptypes[i_record],        false),
			Params:       binaryen.getTypeFromHeapType(heaptypes[i_params],        false),
			ListArray:    binaryen.getTypeFromHeapType(heaptypes[i_list_array],    false),
			DictArray:    binaryen.getTypeFromHeapType(heaptypes[i_dict_array],    false),
			MapArray:     binaryen.getTypeFromHeapType(heaptypes[i_map_array],     false),
			Signature:    binaryen.getTypeFromHeapType(heaptypes[i_signature],     false),
			List:         binaryen.getTypeFromHeapType(heaptypes[i_list],          false),
			Dict:         binaryen.getTypeFromHeapType(heaptypes[i_dict],          false),
			Map:          binaryen.getTypeFromHeapType(heaptypes[i_map],           false),
			Closure:      binaryen.getTypeFromHeapType(heaptypes[i_closure],       false),
			Value:        binaryen.getTypeFromHeapType(heaptypes[i_value],         false),
			Data:         binaryen.getTypeFromHeapType(heaptypes[i_data],          false),
			Object:       binaryen.getTypeFromHeapType(heaptypes[i_object],        false),
			Class:        binaryen.getTypeFromHeapType(heaptypes[i_class],         false),
			CplPrimitive: binaryen.getTypeFromHeapType(heaptypes[i_cpl_primitive], false),
			CplString:    binaryen.getTypeFromHeapType(heaptypes[i_cpl_string],    false),
			CplTuple:     binaryen.getTypeFromHeapType(heaptypes[i_cpl_tuple],     false),
			CplRecord:    binaryen.getTypeFromHeapType(heaptypes[i_cpl_record],    false),
			CplList:      binaryen.getTypeFromHeapType(heaptypes[i_cpl_list],      false),
			CplDict:      binaryen.getTypeFromHeapType(heaptypes[i_cpl_dict],      false),
			CplMap:       binaryen.getTypeFromHeapType(heaptypes[i_cpl_map],       false),
			CplFunction:  binaryen.getTypeFromHeapType(heaptypes[i_cpl_function],  false),
			Exception:    binaryen.getTypeFromHeapType(heaptypes[i_exception],     false),
			Maybe:        binaryen.getTypeFromHeapType(heaptypes[i_maybe],         false),
			Result:       binaryen.getTypeFromHeapType(heaptypes[i_result],        false),
		},

		reftypeNullRegistry: {
			Property:  binaryen.getTypeFromHeapType(heaptypes[i_property],  true), // only used as the fields of `$DictArray`
			Case:      binaryen.getTypeFromHeapType(heaptypes[i_case],      true), // only used as the fields of `$MapArray`
			Tuple:     binaryen.getTypeFromHeapType(heaptypes[i_tuple],     true), // only used as the fields of `$Signature` and `$Closure`
			Params:    binaryen.getTypeFromHeapType(heaptypes[i_params],    true), // only used as the fields of `$Signature`
			Value:     binaryen.getTypeFromHeapType(heaptypes[i_value],     true), // only used as the fields of `$ListArray`, `$Signature`, and `$Maybe`
			Class:     binaryen.getTypeFromHeapType(heaptypes[i_class],     true), // only used as the fields of `$Class`
			Exception: binaryen.getTypeFromHeapType(heaptypes[i_exception], true), // only used as the fields of `$Signature`, `$Exception`, and `$Result`
		},
	};
})();



export class VirtualMachine {
	/** The Binaryen module that holds static types and functions, independent of any source program. */
	public readonly mod: binaryen.Module = WASM_MODULE;

	/** A lookup table for heap types created by a Binaryen TypeBuilder. */
	public readonly heaptype: HeaptypeRegistry;

	/** A registry of reference types. */
	public readonly reftype: ReftypeRegistry;

	/** A registry of reference-null types. */
	public readonly reftypeNull: ReftypeNullRegistry;

	public readonly globalImportDataMap: ReadonlyMap<string, {readonly name: string, readonly type: binaryen.Type}>;

	public readonly util     = utils(this);
	public readonly Vect     = new Vect(this);
	public readonly Property = new Property(this);
	public readonly Case     = new Case(this);
	public readonly Record   = new VmRecord(this);
	public readonly List     = new List(this);
	public readonly Dict     = new Dict(this);
	public readonly Map      = new VmMap(this);
	public readonly Value    = new Value(this);
	public readonly Object   = new VmObject(this);
	public readonly Class    = new VmClass(this);
	public readonly op       = ops(this);


	public constructor() {
		if (!this.mod.validate()) {
			throw new Error('Invalid WebAssembly module in VirtualMachine.');
		}

		({
			heaptypeRegistry:    this.heaptype,
			reftypeRegistry:     this.reftype,
			reftypeNullRegistry: this.reftypeNull,
		} = TYPES);

		this.globalImportDataMap = new Map([
			['Property#TOMBSTONE', {name: 'Property.TOMBSTONE', type: this.reftype.Property}],
			['Case#TOMBSTONE',     {name: 'Case.TOMBSTONE',     type: this.reftype.Case}],

			['Value#VOID',  {name: 'Value.VOID',  type: this.reftype.Value}],
			['Value#NULL',  {name: 'Value.NULL',  type: this.reftype.CplPrimitive}],
			['Value#FALSE', {name: 'Value.FALSE', type: this.reftype.CplPrimitive}],
			['Value#TRUE',  {name: 'Value.TRUE',  type: this.reftype.CplPrimitive}],

			['Class#CLASS',     {name: 'Class.CLASS',     type: this.reftype.Class}],
			['Class#NULL',      {name: 'Class.NULL',      type: this.reftype.Class}],
			['Class#BOOLEAN',   {name: 'Class.BOOLEAN',   type: this.reftype.Class}],
			['Class#SYMBOL',    {name: 'Class.SYMBOL',    type: this.reftype.Class}],
			['Class#INTEGER',   {name: 'Class.INTEGER',   type: this.reftype.Class}],
			['Class#NATURAL',   {name: 'Class.NATURAL',   type: this.reftype.Class}],
			['Class#FLOAT',     {name: 'Class.FLOAT',     type: this.reftype.Class}],
			['Class#STRING',    {name: 'Class.STRING',    type: this.reftype.Class}],
			['Class#OBJECT',    {name: 'Class.OBJECT',    type: this.reftype.Class}],
			['Class#LIST',      {name: 'Class.LIST',      type: this.reftype.Class}],
			['Class#DICT',      {name: 'Class.DICT',      type: this.reftype.Class}],
			['Class#SET',       {name: 'Class.SET',       type: this.reftype.Class}],
			['Class#MAP',       {name: 'Class.MAP',       type: this.reftype.Class}],
			['Class#EXCEPTION', {name: 'Class.EXCEPTION', type: this.reftype.Class}],
			['Class#MAYBE',     {name: 'Class.MAYBE',     type: this.reftype.Class}],
			['Class#NONE',      {name: 'Class.NONE',      type: this.reftype.Class}],
			['Class#SOME',      {name: 'Class.SOME',      type: this.reftype.Class}],
			['Class#RESULT',    {name: 'Class.RESULT',    type: this.reftype.Class}],
			['Class#FAIL',      {name: 'Class.FAIL',      type: this.reftype.Class}],
			['Class#OK',        {name: 'Class.OK',        type: this.reftype.Class}],
			['Class#FUNCTION',  {name: 'Class.FUNCTION',  type: this.reftype.Class}],
		]);
	}
}
