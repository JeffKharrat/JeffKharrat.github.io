export const ROOMS=[];
// g: d donut, e eye and reactor, s surface. q: sector or building number
export const R=(id,g,q,where,no,ja,en,size,notes,build,cam,x={})=>ROOMS.push({id,g,q,where,no,ja,en,size,notes,build,cam,...x});
