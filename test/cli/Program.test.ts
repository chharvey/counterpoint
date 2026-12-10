import * as test from 'node:test';
import {
	CodeGenerator,
	Program,
} from '../../src/index.ts';
import {
	setupScript,
} from '../utils.ts';



test.suite('Program', () => {
	test.suite('#setupMain', () => {
		test.test('empty WASM module validates successfully.', () => {
			const cg = new CodeGenerator();
			new Program('').setupMain(cg, cg.wasm.nop()); // assert does not throw
		});

		test.test('nonempty WASM module validates successfully.', () => {
			const constants = `
				null;
				false;
				@hello;
				42;
				4.2;
			`;
			const variables = `
				val mut a: null  = null;
				val mut b: bool  = false;
				val mut c: sym   = @hello;
				val mut d: int   = 42;
				val mut e: float = 4.2;

				a;
				b;
				c;
				d;
				e;

				val user: (name: str) = (name= "Alan");
				"""Hello, {{user.name}}, you have {{2 * 3}} new messages.""";
			`;
			const collection_literals = `
				();

				val mut x1: int = 42;
				(x1, 4.2, (null,));

				[];

				val mut x2: int = 42;
				[x2, 4.2, (null,), x2/2, @e];

				{};

				{x2, 4.2, (null,), x2/2, @e};

				val mut x3: int = 42;
				(a= x3, b= 4.2, c= (null,), d= x3/2, e= @e);

				@b;
				@c;
				@a;
				@bb;
				@cc;
				@aa;
				@bbb;
				@ccc;
				@aaa;
				(a= 42, aa= false, b= 4.2);
				(aa= true, c= null, a= 42);
				(b= 42, bb= 4.2, bbb= null);

				val mut x4: int = 42;
				[a= x4, b= 4.2, c= (null,), d= x4/2, e= @e];

				@b;
				@c;
				@a;
				@bb;
				@cc;
				@aa;
				@bbb;
				@ccc;
				@aaa;
				[a= 42, aa= false, b= 4.2];
				[aa= true, c= null, a= 42];
				[b= 42, c= 4.2, aaa= null];

				{1.1 -> x4, 2.2 -> 4.2, 3.3 -> (null,), 4.4 -> x4/2, 5.5 -> @e};
			`;
			const accessors = `
				val mut tup1: (int, int, ?: int) = (42, 43);
				val mut rec1: (a: int, b: int, c?: int) = (a= 42, b= 43);

				(x1, 43, 44).2;
				tup1.0;
				tup1.1;

				(a= x2, b= 43, c= 44).c;
				rec1.a;
				rec1.b;
			`;
			const calls_ctors = `
				List.<int>((2, 3, 5));
				List.<int>([2, 3, 5]);
				List.<int>({2, 3, 5});
				Dict.<int>(( (@a, 2), (@b, 3), (@c, 5) ));
				Dict.<int>((a= 2, b= 3, c= 5));
				Dict.<int>([ (@a, 2), (@b, 3), (@c, 5) ]);
				Dict.<int>([a= 2, b= 3, c= 5]);
				Dict.<int>({ (@a, 2), (@b, 3), (@c, 5) });
				Dict.<int>({@a -> 2, @b -> 3, @c -> 5});
				Set.<int>((2, 3, 5));
				Set.<int>([2, 3, 5]);
				Set.<int>({2, 3, 5});
				Map.<float, int>(( (1.414, 2), (1.732, 3), (2.236, 5) ));
				Map.<float, int>([ (1.414, 2), (1.732, 3), (2.236, 5) ]);
				Map.<float, int>({ (1.414, 2), (1.732, 3), (2.236, 5) });
				Map.<float, int>({1.414 -> 2, 1.732 -> 3, 2.236 -> 5});
			`;
			const calls_gets = `
				val mut list1: [int] = [42, 43];
				val mut dict1: [:int] = [a= 42, c= 43];
				val 'set1': {float} = {4.2, 2.4};
				val map1: {float -> int} = {4.2 -> 42, 2.4 -> 24};

				'List#get'.<int>([x3, 43, 44], 1 + 1);
				'List#get'.<int>(list1, 0);
				'List#get'.<int>(list1, 3);
				'List#get'.<int>(list1, -1);

				'Dict#get'.<int>([a= x4, b= 43, c= 44], @b);
				'Dict#get'.<int>(dict1, @a);
				'Dict#get'.<int>(dict1, @c);

				'Set#has'.<float>('set1', 4.2);
				'Set#has'.<float>('set1', 3.3);

				'Map#get'.<float, int>(map1, 4.2);
				'Map#get'.<float, int>(map1, 3.3);
			`;
			const calls_sets = `
				val mut list2: mut [int] = [42, 43];
				val mut dict2: mut [:int] = [a= 42, c= 43];
				val 'set2': mut {float} = {4.2, 2.4};
				val map2: mut {float -> int} = {4.2 -> 42, 2.4 -> 24};

				'List#set'.<int>([x1, 43, 44], 1 + 1, 45);
				'List#set'.<int>(list2, 0, 46);
				'List#set'.<int>(list2, 2, 47);

				'Dict#set'.<int>([a= x2, b= 43, c= 44], @b, 45);
				'Dict#set'.<int>(dict2, @a, 46);
				'Dict#set'.<int>(dict2, @c, 47);

				'Set#delete'.<int>({x3, x4}, x3);
				'Set#delete'.<float>('set2', 4.2);
				'Set#put'.<float>('set2', 3.3);

				'Map#set'.<int, float>({x3 -> 4.2, x4 -> 2.4}, x3, 2.4);
				'Map#set'.<float, int>(map2, 4.2, 21);
				'Map#set'.<float, int>(map2, 3.3, 21);
			`;
			const operators = `
				!null;
				!false;
				!@hello;
				!42;
				!4.2;

				?null;
				?false;
				?@hello;
				?42;
				?4.2;

				-(42);
				-(4.2);

				2 + 3;
				2 - 3;
				2 * 3;
				2 / 3;
				2 ^ 3;

				+2 + +3;
				+2 - +3;
				+2 * +3;
				+2 / +3;
				+2 ^ +3;

				2.0 + 3.0;
				2.0 - 3.0;
				2.0 * 3.0;
				2.0 / 3.0;
				2.0 ^ 3.0;

				2 < 3.0;
				2 > 3.0;
				2 <= 3.0;
				2 >= 3.0;

				2.0 === 3;
				2.0 ==  3;
			`;
			const reassignments = `
				set a = null;
				set b = true;
				set c = @world;
				set d = 43;
				set e = 4.3;
			`;
			const src = `{ ${[
				constants,
				variables,
				collection_literals,
				accessors,
				calls_ctors,
				calls_gets,
				calls_sets,
				operators,
				reassignments,
			].join('')} }`;
			const cg = new CodeGenerator();
			new Program(src).setupMain(cg, setupScript(src, {codegen: false}).builder.codegen(cg)); // assert does not throw
		});
	});
});
