
function endpointCreationFunction(node, fullPath, contentArray,router) {
  if(node.path && node.content) {
    router.get(fullPath, function (req, res) {
      console.log("serve app content");
      console.log("Query depth: " + req.query.depth);
      const _contentArray = [...contentArray];
      Array(req.query.depth ?? 0).fill(1).forEach((_,index) => { _contentArray[index] = null });
      res.send({ html: _contentArray });
    });
  }
};

export function createEndpointsFromRouteConfig(node, accPath, contentArray, router) {
  for(const child of node.children) {
    const _contentArray = [...contentArray, child.content];
    const childPath = accPath + child.path;
    // create endpoint
    endpointCreationFunction(child, childPath, _contentArray, router);
    // recursion
    if(child.children) {
      createEndpointsFromRouteConfig(child, childPath, _contentArray, router);
    }
  }
}



// used to insert JavaScript function generated HTML into static HTML
// n: zero-based index of the placeholder occurrence to replace (default: the first).
// If there is no nth occurrence, the template is returned unchanged.
export function interpolator(template, content, n = 0) {
  const PLACEHOLDER = '<p replaceme></p>';
  let index = template.indexOf(PLACEHOLDER);
  for(let i = 0; i < n && index !== -1; i++) {
    index = template.indexOf(PLACEHOLDER, index + PLACEHOLDER.length);
  }
  if(index === -1) return template;
  return template.slice(0, index) + template.slice(index).replace(PLACEHOLDER, content);
}


