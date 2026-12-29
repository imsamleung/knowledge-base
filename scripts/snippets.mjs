import { loader } from './markdown.mjs';
export default function load(text) {
  return loader(text, this.resourcePath, (file) => this.addDependency(file));
}
