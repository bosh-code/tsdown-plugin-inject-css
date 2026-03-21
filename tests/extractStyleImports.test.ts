import { describe, it, expect } from 'vitest';
import { extractStyleImports } from '../src/index';

describe('extractStyleImports', () => {
  describe('side-effect imports', () => {
    it('should extract simple CSS import', () => {
      const code = `import './style.css';`;
      expect(extractStyleImports(code)).toEqual(['./style.css']);
    });

    it('should extract CSS import with double quotes', () => {
      const code = `import "./style.css";`;
      expect(extractStyleImports(code)).toEqual(['./style.css']);
    });

    it('should extract CSS import without relative path', () => {
      const code = `import 'style.css';`;
      expect(extractStyleImports(code)).toEqual(['style.css']);
    });

    it('should extract CSS import with query parameters', () => {
      const code = `import './style.css?inline';`;
      expect(extractStyleImports(code)).toEqual(['./style.css?inline']);
    });

    it('should extract multiple CSS imports', () => {
      const code = `
        import './base.css';
        import './theme.css';
      `;
      expect(extractStyleImports(code)).toEqual(['./base.css', './theme.css']);
    });

    it('should not extract non-CSS imports', () => {
      const code = `
        import './utils.js';
        import { foo } from './bar.ts';
      `;
      expect(extractStyleImports(code)).toEqual([]);
    });
  });

  describe('named imports (CSS Modules)', () => {
    it('should extract default import from CSS module', () => {
      const code = `import styles from './Button.module.css';`;
      expect(extractStyleImports(code)).toEqual(['./Button.module.css']);
    });

    it('should extract namespace import from CSS module', () => {
      const code = `import * as styles from './Button.module.css';`;
      expect(extractStyleImports(code)).toEqual(['./Button.module.css']);
    });

    it('should extract named import with query parameters', () => {
      const code = `import styles from './Button.module.css?modules';`;
      expect(extractStyleImports(code)).toEqual(['./Button.module.css?modules']);
    });

    it('should not extract named imports from non-CSS files', () => {
      const code = `import utils from './utils.js';`;
      expect(extractStyleImports(code)).toEqual([]);
    });
  });

  describe('destructured imports', () => {
    it('should extract destructured import from CSS file', () => {
      const code = `import { className } from './style.css';`;
      expect(extractStyleImports(code)).toEqual(['./style.css']);
    });

    it('should extract destructured import with multiple names', () => {
      const code = `import { className, anotherClass } from './style.module.css';`;
      expect(extractStyleImports(code)).toEqual(['./style.module.css']);
    });

    it('should not extract destructured imports from non-CSS files', () => {
      const code = `import { foo, bar } from './utils.js';`;
      expect(extractStyleImports(code)).toEqual([]);
    });
  });

  describe('mixed imports', () => {
    it('should extract all CSS import types from mixed code', () => {
      const code = `
        import './global.css';
        import styles from './Button.module.css';
        import { theme } from './theme.css';
        import { helper } from './utils.ts';
        import './reset.css?inline';
      `;
      expect(extractStyleImports(code)).toEqual([
        './global.css',
        './reset.css?inline',
        './Button.module.css',
        './theme.css'
      ]);
    });

    it('should handle code with no imports', () => {
      const code = `const x = 1; console.log(x);`;
      expect(extractStyleImports(code)).toEqual([]);
    });

    it('should handle empty string', () => {
      expect(extractStyleImports('')).toEqual([]);
    });
  });

  describe('edge cases', () => {
    it('should handle CSS imports in minified code with spaces', () => {
      // Note: The regex requires at least one space after 'import'
      const code = `import './a.css';import b from './b.module.css';`;
      expect(extractStyleImports(code)).toEqual(['./a.css', './b.module.css']);
    });

    it('should handle nested paths', () => {
      const code = `import './components/Button/style.css';`;
      expect(extractStyleImports(code)).toEqual(['./components/Button/style.css']);
    });

    it('should handle parent directory paths', () => {
      const code = `import '../shared/styles.css';`;
      expect(extractStyleImports(code)).toEqual(['../shared/styles.css']);
    });

    it('should handle scoped package CSS imports', () => {
      const code = `import '@scope/package/style.css';`;
      expect(extractStyleImports(code)).toEqual(['@scope/package/style.css']);
    });
  });
});
