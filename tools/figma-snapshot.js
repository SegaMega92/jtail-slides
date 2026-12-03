// Paste this function into a Figma plugin/MCP execution. It is read-only.
// await captureJtailIcons('80:1651') returns inventory and the upstream signature.
// await captureJtailIcons('80:1651', 0, 32) returns the first batch of SVGs.
async function captureJtailIcons(sectionId, offset = 0, batchSize = 0) {
  const section = await figma.getNodeByIdAsync(sectionId);
  if (!section || !('children' in section)) throw Error('Section unavailable');
  const icons = [];
  function walk(node, ancestors) {
    const shape = node.type === 'COMPONENT' || node.type === 'INSTANCE';
    const example = sectionId === '80:15622' && node.type === 'FRAME' &&
      /^[a-z][a-z0-9-]*$/.test(node.name) && node.name !== 'social' &&
      node.children.length > 0 && node.children.every(c => ['VECTOR','RECTANGLE','ELLIPSE','BOOLEAN_OPERATION','LINE','POLYGON','GROUP'].includes(c.type));
    if (shape || example) { icons.push({node, ancestors}); return; }
    if ('children' in node) for (const child of node.children) walk(child, [...ancestors,node.name]);
  }
  walk(section, []);
  const entries = icons.map(({node,ancestors}) => ({
    id:node.id, name:node.name, width:node.width, height:node.height, path:ancestors
  }));
  if (batchSize > 0) {
    const result = [];
    for (const {node} of icons.slice(offset, offset + batchSize)) {
      result.push({id:node.id, name:node.name, svg:await node.exportAsync({format:'SVG_STRING'})});
    }
    return result;
  }
  const keys = entries.map(r=>r.id+'|'+r.name).sort().join('\n');
  let hash = 2166136261;
  for (let i=0;i<keys.length;i++) hash = Math.imul(hash ^ keys.charCodeAt(i),16777619) >>> 0;
  return {id:section.id,name:section.name,count:entries.length,signature:hash.toString(16).padStart(8,'0'),entries};
}
