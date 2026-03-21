import { describe, it, expect, beforeEach } from 'vitest';
import type { Plugin, OutputChunk, OutputAsset, NormalizedOutputOptions, OutputBundle } from 'rolldown';
import injectCssPlugin from '../src/index';

describe('injectCssPlugin', () => {
  let plugin: Plugin;

  beforeEach(() => {
    plugin = injectCssPlugin();
  });

  describe('plugin metadata', () => {
    it('should have correct plugin name', () => {
      expect(plugin.name).toBe('tsdown:lib-inject-css');
    });

    it('should have required hooks', () => {
      expect(plugin.outputOptions).toBeDefined();
      expect(plugin.transform).toBeDefined();
      expect(plugin.renderChunk).toBeDefined();
      expect(plugin.generateBundle).toBeDefined();
    });
  });

  describe('outputOptions hook', () => {
    it('should set hoistTransitiveImports to false by default', () => {
      const outputOptions = (plugin.outputOptions as Function)({});
      expect(outputOptions.hoistTransitiveImports).toBe(false);
    });

    it('should not override explicit hoistTransitiveImports setting', () => {
      const outputOptions = (plugin.outputOptions as Function)({
        hoistTransitiveImports: true
      });
      expect(outputOptions.hoistTransitiveImports).toBe(true);
    });

    it('should preserve other output options', () => {
      const outputOptions = (plugin.outputOptions as Function)({
        format: 'es',
        dir: 'dist'
      });
      expect(outputOptions.format).toBe('es');
      expect(outputOptions.dir).toBe('dist');
      expect(outputOptions.hoistTransitiveImports).toBe(false);
    });
  });

  describe('transform hook', () => {
    it('should return null for non-JS/TS files', () => {
      const result = (plugin.transform as Function)('content', 'file.css');
      expect(result).toBeNull();
    });

    it('should return null for .d.ts files', () => {
      const result = (plugin.transform as Function)('content', 'file.d.ts');
      expect(result).toBeNull();
    });

    it('should process .ts files', () => {
      const code = `import './style.css';`;
      const result = (plugin.transform as Function)(code, 'component.ts');
      expect(result).toBeNull(); // Transform doesn't modify code, just tracks imports
    });

    it('should process .tsx files', () => {
      const code = `import './style.css';`;
      const result = (plugin.transform as Function)(code, 'component.tsx');
      expect(result).toBeNull();
    });

    it('should process .js files', () => {
      const code = `import './style.css';`;
      const result = (plugin.transform as Function)(code, 'component.js');
      expect(result).toBeNull();
    });

    it('should process .jsx files', () => {
      const code = `import './style.css';`;
      const result = (plugin.transform as Function)(code, 'component.jsx');
      expect(result).toBeNull();
    });
  });

  describe('CSS injection integration', () => {
    it('should inject ES module CSS import into chunk', () => {
      // Simulate the full plugin lifecycle
      const plugin = injectCssPlugin();

      // 1. Transform: capture CSS imports
      (plugin.transform as Function)(`import './style.css';`, '/src/index.ts');

      // 2. RenderChunk: map modules to chunks
      const chunk: Partial<OutputChunk> = {
        fileName: 'index.js',
        modules: { '/src/index.ts': {} as any }
      };
      (plugin.renderChunk as Function)('', chunk);

      // 3. GenerateBundle: inject CSS imports
      const options: Partial<NormalizedOutputOptions> = { format: 'es' };
      const bundle: OutputBundle = {
        'style.css': { type: 'asset', fileName: 'style.css' } as OutputAsset,
        'index.js': {
          type: 'chunk',
          fileName: 'index.js',
          code: 'const x = 1;\nexport { x };',
          modules: { '/src/index.ts': {} as any }
        } as OutputChunk
      };

      (plugin.generateBundle as Function)(options, bundle);

      const outputChunk = bundle['index.js'] as OutputChunk;
      expect(outputChunk.code).toContain("import './style.css';");
    });

    it('should inject CommonJS CSS require into chunk', () => {
      const plugin = injectCssPlugin();

      (plugin.transform as Function)(`import './style.css';`, '/src/index.ts');

      const chunk: Partial<OutputChunk> = {
        fileName: 'index.cjs',
        modules: { '/src/index.ts': {} as any }
      };
      (plugin.renderChunk as Function)('', chunk);

      const options: Partial<NormalizedOutputOptions> = { format: 'cjs' };
      const bundle: OutputBundle = {
        'style.css': { type: 'asset', fileName: 'style.css' } as OutputAsset,
        'index.cjs': {
          type: 'chunk',
          fileName: 'index.cjs',
          code: 'const x = 1;\nmodule.exports = { x };',
          modules: { '/src/index.ts': {} as any }
        } as OutputChunk
      };

      (plugin.generateBundle as Function)(options, bundle);

      const outputChunk = bundle['index.cjs'] as OutputChunk;
      expect(outputChunk.code).toContain("require('./style.css');");
    });

    it('should not inject CSS into non-JS chunks', () => {
      const plugin = injectCssPlugin();

      (plugin.transform as Function)(`import './style.css';`, '/src/index.ts');

      const chunk: Partial<OutputChunk> = {
        fileName: 'index.d.ts',
        modules: { '/src/index.ts': {} as any }
      };
      (plugin.renderChunk as Function)('', chunk);

      const options: Partial<NormalizedOutputOptions> = { format: 'es' };
      const bundle: OutputBundle = {
        'style.css': { type: 'asset', fileName: 'style.css' } as OutputAsset,
        'index.d.ts': {
          type: 'chunk',
          fileName: 'index.d.ts',
          code: 'export declare const x: number;',
          modules: { '/src/index.ts': {} as any }
        } as OutputChunk
      };

      (plugin.generateBundle as Function)(options, bundle);

      const outputChunk = bundle['index.d.ts'] as OutputChunk;
      expect(outputChunk.code).not.toContain("import './style.css';");
    });

    it('should handle multiple CSS files', () => {
      const plugin = injectCssPlugin();

      (plugin.transform as Function)(
        `import './base.css';\nimport styles from './Button.module.css';`,
        '/src/index.ts'
      );

      const chunk: Partial<OutputChunk> = {
        fileName: 'index.js',
        modules: { '/src/index.ts': {} as any }
      };
      (plugin.renderChunk as Function)('', chunk);

      const options: Partial<NormalizedOutputOptions> = { format: 'es' };
      const bundle: OutputBundle = {
        'base.css': { type: 'asset', fileName: 'base.css' } as OutputAsset,
        'Button.module.css': { type: 'asset', fileName: 'Button.module.css' } as OutputAsset,
        'index.js': {
          type: 'chunk',
          fileName: 'index.js',
          code: 'const x = 1;\nexport { x };',
          modules: { '/src/index.ts': {} as any }
        } as OutputChunk
      };

      (plugin.generateBundle as Function)(options, bundle);

      const outputChunk = bundle['index.js'] as OutputChunk;
      expect(outputChunk.code).toContain("import './base.css';");
      expect(outputChunk.code).toContain("import './Button.module.css';");
    });

    it('should handle chunks without CSS imports', () => {
      const plugin = injectCssPlugin();

      (plugin.transform as Function)(`const x = 1;`, '/src/utils.ts');

      const chunk: Partial<OutputChunk> = {
        fileName: 'utils.js',
        modules: { '/src/utils.ts': {} as any }
      };
      (plugin.renderChunk as Function)('', chunk);

      const options: Partial<NormalizedOutputOptions> = { format: 'es' };
      const bundle: OutputBundle = {
        'utils.js': {
          type: 'chunk',
          fileName: 'utils.js',
          code: 'const x = 1;\nexport { x };',
          modules: { '/src/utils.ts': {} as any }
        } as OutputChunk
      };

      (plugin.generateBundle as Function)(options, bundle);

      const outputChunk = bundle['utils.js'] as OutputChunk;
      expect(outputChunk.code).toBe('const x = 1;\nexport { x };');
    });

    it('should fallback to single CSS file when no exact match found', () => {
      const plugin = injectCssPlugin();

      // Import a CSS file that will be bundled into a differently named output
      (plugin.transform as Function)(`import './components/Button/style.css';`, '/src/index.ts');

      const chunk: Partial<OutputChunk> = {
        fileName: 'index.js',
        modules: { '/src/index.ts': {} as any }
      };
      (plugin.renderChunk as Function)('', chunk);

      const options: Partial<NormalizedOutputOptions> = { format: 'es' };
      const bundle: OutputBundle = {
        // Output CSS has a different name (bundled)
        'bundle.css': { type: 'asset', fileName: 'bundle.css' } as OutputAsset,
        'index.js': {
          type: 'chunk',
          fileName: 'index.js',
          code: 'const x = 1;\nexport { x };',
          modules: { '/src/index.ts': {} as any }
        } as OutputChunk
      };

      (plugin.generateBundle as Function)(options, bundle);

      const outputChunk = bundle['index.js'] as OutputChunk;
      // Should fallback to the single CSS file
      expect(outputChunk.code).toContain("import './bundle.css';");
    });
  });

  describe('plugin isolation', () => {
    it('should create independent plugin instances', () => {
      const plugin1 = injectCssPlugin();
      const plugin2 = injectCssPlugin();

      // Transform with plugin1
      (plugin1.transform as Function)(`import './style1.css';`, '/src/a.ts');

      // Transform with plugin2
      (plugin2.transform as Function)(`import './style2.css';`, '/src/b.ts');

      // Each plugin should track its own imports
      const chunk1: Partial<OutputChunk> = {
        fileName: 'a.js',
        modules: { '/src/a.ts': {} as any }
      };
      (plugin1.renderChunk as Function)('', chunk1);

      const chunk2: Partial<OutputChunk> = {
        fileName: 'b.js',
        modules: { '/src/b.ts': {} as any }
      };
      (plugin2.renderChunk as Function)('', chunk2);

      const options: Partial<NormalizedOutputOptions> = { format: 'es' };

      const bundle1: OutputBundle = {
        'style1.css': { type: 'asset', fileName: 'style1.css' } as OutputAsset,
        'a.js': {
          type: 'chunk',
          fileName: 'a.js',
          code: 'export const a = 1;',
          modules: { '/src/a.ts': {} as any }
        } as OutputChunk
      };

      const bundle2: OutputBundle = {
        'style2.css': { type: 'asset', fileName: 'style2.css' } as OutputAsset,
        'b.js': {
          type: 'chunk',
          fileName: 'b.js',
          code: 'export const b = 2;',
          modules: { '/src/b.ts': {} as any }
        } as OutputChunk
      };

      (plugin1.generateBundle as Function)(options, bundle1);
      (plugin2.generateBundle as Function)(options, bundle2);

      expect((bundle1['a.js'] as OutputChunk).code).toContain("import './style1.css';");
      expect((bundle1['a.js'] as OutputChunk).code).not.toContain('style2.css');

      expect((bundle2['b.js'] as OutputChunk).code).toContain("import './style2.css';");
      expect((bundle2['b.js'] as OutputChunk).code).not.toContain('style1.css');
    });
  });
});
