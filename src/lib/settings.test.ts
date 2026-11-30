import { describe, expect, it } from 'vitest';
import { DEFAULT_ENABLED, sanitizeEnabled, toggleLanguage } from './settings';

describe('ajustes de idiomas', () => {
  it('por defecto: sueco y noruego', () => {
    expect(DEFAULT_ENABLED).toEqual(['SV', 'NB']);
  });

  it('el sueco siempre está y se respeta el orden de la config', () => {
    expect(sanitizeEnabled(['FI', 'NB'])).toEqual(['SV', 'NB', 'FI']);
    expect(sanitizeEnabled(['DA', 'XX', 3])).toEqual(['SV', 'DA']);
  });

  it('valores corruptos o con un solo idioma → valores por defecto', () => {
    expect(sanitizeEnabled(null)).toEqual(['SV', 'NB']);
    expect(sanitizeEnabled('SV')).toEqual(['SV', 'NB']);
    expect(sanitizeEnabled(['SV'])).toEqual(['SV', 'NB']);
  });

  it('añadir y quitar idiomas', () => {
    expect(toggleLanguage(['SV', 'NB'], 'DA')).toEqual(['SV', 'NB', 'DA']);
    expect(toggleLanguage(['SV', 'NB', 'DA', 'FI'], 'NB')).toEqual(['SV', 'DA', 'FI']);
    expect(toggleLanguage(['SV', 'DA'], 'FI')).toEqual(['SV', 'DA', 'FI']);
  });

  it('el sueco no se puede quitar', () => {
    expect(toggleLanguage(['SV', 'NB'], 'SV')).toEqual(['SV', 'NB']);
  });

  it('no se puede quitar el último idioma con el que comparar', () => {
    expect(toggleLanguage(['SV', 'NB'], 'NB')).toEqual(['SV', 'NB']);
  });
});
