import * as assert from 'node:assert';



/** A non-empty array. */
export type NonemptyArray<T> = [T, ...T[]];



/** Returns the constructor type or any possible subtype of the given type. */
export type ConstructorType<Class extends object> = abstract new (...args: any[]) => Class; // eslint-disable-line @typescript-eslint/no-explicit-any



/* The type of keys in a map or record. */
export type Keys<M> = (
	M extends ReadonlyMap<infer K, unknown> ? K :
	M extends WeakMap    <infer K, unknown> ? K :
	M extends Record     <infer K, unknown> ? K :
	never
);

/* The type of values in a map or record. */
export type Values<M> = (
	M extends ReadonlyMap<unknown,     infer V> ? V :
	M extends WeakMap    <object,      infer V> ? V :
	M extends Record     <PropertyKey, infer V> ? V :
	never
);



/**
 * Assert an object is an instance of a class,
 * using the `instanceof` operator.
 * @param obj  - the object
 * @param cons - the class or constructor function
 * @throws {AssertionError} if false
 */
export function assert_instanceof<Class extends object>(obj: unknown, cons: ConstructorType<Class>, err?: Parameters<typeof assert.ok>[1]): asserts obj is Class {
	return assert.ok(obj instanceof cons, err || `${obj} should be an instance of ${cons.name || cons}.`); // eslint-disable-line @typescript-eslint/prefer-nullish-coalescing --- `err` could be the empty string
}



export function assert_context_name(context: ClassMethodDecoratorContext, name: string): void {
	return assert.strictEqual(context.name, name, `This decorator may only be used on methods named \`${name}\`.`);
}



/**
 * Compare the arguments by some given definition.
 *
 * If the arguments are strictly equal (`===`)
 * or both are nullish, the value of `test_strict_equal`
 * is returned (`true` by default).
 * If not, the `comparator` function is called;
 * if `comparator` is not given, returns false.
 *
 * A use case of providing `test_strict_equal= false` would be
 * if you want to check inequality, e.g. whether
 * `arg0` is less than but not equal to `arg1`
 * by some provided definition.
 *
 * @param arg0              the first argument
 * @param arg1              the second argument
 * @param comparator        the optional compare function
 * @param test_strict_equal the value to return if `arg0 === arg1` (or both are nullish) @default true
 * @return                  the comparison of the arguments
 */
export function compare_nullish_values<T extends object>(
	arg0:              T | null | undefined,
	arg1:              T | null | undefined,
	comparator?:       (v0: T, v1: T) => boolean,
	test_strict_equal: boolean = true,
): boolean {
	arg0 ??= undefined;
	arg1 ??= undefined;
	if (arg0 === arg1) {
		return test_strict_equal;
	}
	return !!arg0 && !!arg1 && (comparator?.(arg0, arg1) ?? false);
}
