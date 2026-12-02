// iterate path url string, segment by segment (e.g. /learn/interval-game)
export function iteratePath(path, func) {
  path.split("/").filter((_,index) => index).forEach((value,index) => {
    func(value,index);
  });
};