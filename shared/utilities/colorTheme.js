import { oklch, formatCss } from 'culori';

// some brand colors (hues) that define preset themes
export const presetHues = {
	cherry: 7,
	mustard: 102,
	mint: 158,
	lavendar: 263,
	anemone: 303,
};

// use this wherever a theme isn't defined
export const DEFAULT_HUE = presetHues.lavendar;

/**
 * Render a CSS variable for a given base hue value (OKLCH)
 * @param {number | string} value - an OKLCH hue value, between 0 and 360
 * @returns {string}
 */
export function setBaseHue(value) {
	return `--base-h: ${value}deg;`;
}

/**
 *
 * @param {string} hex - hex code for a color
 * @returns {string} - CSS color, `oklch(0% 0 0deg)`
 */
export function hexToOKLCH(hex) {
	return formatCss({
		mode: 'oklch',
		...oklch(hex),
	});
}

/**
 * Determine if the provided theme provides a dark mode
 * @param {import('./kirby/types.ts').ColorTheme} [theme={}] - Color theme data
 * @returns {boolean}
 */
export function hasDarkMode(theme = {}) {
	const { preset, customBase, customThemes, disableThemeSwitching } = theme;

	// if theme switching (a default and dark mode) has been disabled,
	// stop here
	if (disableThemeSwitching) return false;

	// if a theme name or custom hue are provided, use the default dark theme tokens
	if (preset || customBase) return true;

	// if nothing is provided, use the default hue and the default dark theme tokens
	if (!customThemes || customThemes?.length == 0) return true;

	// if a custom theme is provided, we don't use any defaults (execept relative tokens).
	// if the custom theme object has only one item, then that mode must apply
	// all the time, so we use no dark mode.
	return (
		customThemes?.length > 1 &&
		customThemes?.some(({ mode }) => mode === 'dark')
	);
}

/**
 * Create CSS variables from the name, hue, and/or custom props
 *
 * @param {object} [options] - named params
 * @param {ColorTheme} [...options.theme] - color theme data
 * @param {boolean} [options.inherit=false] - should the theme inherit the parent theme?
 * @returns {string[]} - an array of css variable definitions, e.g. --base-h: 100deg;
 */
export function setThemeStyle(options = {}) {
	const {
		preset,
		customBase,
		customThemes,
		disableThemeSwitching = false,
		inherit = false,
	} = options;

	let styles = [];

	// if a theme preset name is passed as a prop, assign a default hue to the base-h variable
	if (preset) {
		const hueDeg = presetHues[preset.toLowerCase()];
		if (hueDeg) {
			styles.push(setBaseHue(hueDeg));
		} else {
			throw new Error(
				'The theme name does not match any configured color themes.',
			);
		}
	}

	// if a custom hue is passed as a prop, assign it to the base-h variable
	if (customBase) styles.push(setBaseHue(customBase));

	if (customThemes?.length > 0) {
		// if custom color roles are passed as a prop, assign role variables for each
		// that match the tokens in the local styles below
		for (const theme of customThemes) {
			// Default to "Light" - the CMS may pass null if the field hasn't been modified
			let mode = theme?.mode || 'default';
			// If there's only one item in the custom theme object,
			// the mode is always 'default', because it must be used all the time
			if (customThemes.length === 1) mode = 'default';

			for (const role in theme) {
				// if the role value isn't undefined/false
				if (theme[role] && role !== 'mode') {
					// clean up the field name (messy Prismic data) so it matches a color token
					// - stopgap - hopefully won't need this with the new CMS
					const name = role
						.replaceAll('theme_', '')
						.replaceAll('_foreground', '')
						.replaceAll('_color', '');

					const formattedColor = hexToOKLCH(theme[role]);

					styles.push(
						`--custom-${mode.toLowerCase()}-${name}: ${formattedColor};`,
					);
				}
			}
		}
	}

	// if all else fails (no props have been passed in), use the default base hue
	if (styles.length === 0 && !inherit) styles.push(setBaseHue(DEFAULT_HUE));
	return styles.join('');
}
