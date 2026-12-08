/**
 * @license Copyright (c) 2003-2026, CKSource Holding sp. z o.o. All rights reserved.
 * For licensing, see LICENSE.md or https://ckeditor.com/legal/ckeditor-licensing-options
 */

import { describe, it, expect, vi } from 'vitest';
import { defineComponent, h, shallowRef } from 'vue';
import { mount } from '@vue/test-utils';
import { CKEditorError, Essentials, MultiRootEditor, Paragraph } from 'ckeditor5';

import CkeditorMultiRootEditable from '../../src/multiroot/MultiRootEditorEditable.vue';
import { useMultiRootEditor, type UseMultiRootEditorOptions } from '../../src/multiroot/useMultiRootEditor.js';
import { turnOffErrors } from '../_utils/turnofferrors.js';

describe( 'useMultiRootEditor()', () => {
	describe( 'editor option', () => {
		it.each( [
			[ 'the editor class', MultiRootEditor ],
			[ 'a getter that returns the editor class', () => MultiRootEditor ],
			[ 'a ref that holds the editor class', shallowRef( MultiRootEditor ) ]
		] )( 'should create the editor when given %s', async ( _description, editor ) => {
			const onReady = vi.fn();
			const onError = vi.fn();
			const component = mountComposable( { editor, onReady, onError } );

			await vi.waitFor( () => {
				expect( onReady ).toHaveBeenCalledOnce();
				expect( component.find( '.ck-editor__editable' ).html() ).to.contain( '<p>Hello</p>' );
			} );

			expect( onReady.mock.calls[ 0 ]![ 0 ] ).to.be.instanceOf( MultiRootEditor );
			expect( onError ).not.toHaveBeenCalled();

			component.unmount();
		} );

		it( 'should report a runtime error when given the editor class', async () => {
			const onReady = vi.fn();
			const onError = vi.fn();
			const component = mountComposable( { editor: MultiRootEditor, onReady, onError } );

			await vi.waitFor( () => {
				expect( onReady ).toHaveBeenCalledOnce();
			} );

			const editor = onReady.mock.calls[ 0 ]![ 0 ];
			const error = new CKEditorError( 'a-custom-error', editor );

			await turnOffErrors( () => {
				setTimeout( () => {
					throw error;
				} );
			} );

			await vi.waitFor( () => {
				expect( onError ).toHaveBeenCalledWith( error, {
					phase: 'runtime',
					editor
				} );
			} );

			component.unmount();
		} );

		it( 'should report an initialization error when the getter throws', async () => {
			const error = new Error( 'The editor class is not available.' );
			const onReady = vi.fn();
			const onError = vi.fn();
			const component = mountComposable( {
				editor: (): typeof MultiRootEditor => {
					throw error;
				},
				onReady,
				onError
			} );

			await vi.waitFor( () => {
				expect( onError ).toHaveBeenCalledWith( error, {
					phase: 'initialization'
				} );
			} );

			expect( onReady ).not.toHaveBeenCalled();

			component.unmount();
		} );
	} );
} );

function mountComposable(
	options: Pick<UseMultiRootEditorOptions<typeof MultiRootEditor>, 'editor' | 'onReady' | 'onError'>
) {
	return mount( defineComponent( {
		setup() {
			const { instance } = useMultiRootEditor( {
				data: { main: '<p>Hello</p>' },
				config: { licenseKey: 'GPL', plugins: [ Essentials, Paragraph ] },
				...options
			} );

			return () => h( CkeditorMultiRootEditable, {
				rootName: 'main',
				editor: instance.value
			} );
		}
	} ) );
}
