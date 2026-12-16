export function validPath(path) {
  return typeof path === 'string' && !/^(binary|radio|tools|bundles|games|articles|tags|categories|archives|about|pagefind|editor|favorites|stats|threads\.json|discussion)(\/|$)/.test(path)
    && !/[?#\\]/.test(path) && path.split('/').every(part => part.trim() && part !== '.' && part !== '..');
}
