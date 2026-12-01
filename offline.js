/* Store private records and photos separately from the public web app cache. */
const harcourtOffline = (() => {
  let opening;
  function database() {
    opening ||= new Promise((resolve, reject) => {
      const request = indexedDB.open("harcourt-offline", 1);
      request.onupgradeneeded = () => request.result.createObjectStore("data");
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    }).catch(error => { opening = null; throw error; });
    return opening;
  }
  async function transaction(mode, run, done) {
    const db = await database();
    return new Promise((resolve, reject) => {
      const tx = db.transaction("data", mode);
      const request = run(tx.objectStore("data"));
      tx.oncomplete = () => resolve(done ? done() : request.result);
      tx.onabort = () => reject(tx.error || Error("本机保存失败 / Could not save to device"));
    });
  }
  const range = (owner, group) => IDBKeyRange.bound([owner, group], [owner, group, []]);
  const all = (owner, group) => transaction("readonly", store => store.getAll(range(owner, group)));
  const get = (owner, group, id) => transaction("readonly", store => store.get([owner, group, id]));
  const put = (owner, group, id, data) => transaction("readwrite", store => store.put(data, [owner, group, id]));
  const clear = owner => transaction("readwrite", store => store.delete(IDBKeyRange.bound([owner], [owner, []])));
  const sorted = items => items.sort((a,b) => a.time - b.time || a.order - b.order);
  function queue(owner, operations) {
    return transaction("readwrite", store => {
      let last;
      operations.forEach(item => {last=store.put(item,[owner,"pending",item.requestId])});
      return last;
    });
  }
  function sameRecord(a,b) {
    if(a.action==="issues_create"||a.action==="issues_update")return b.action==="issues_update"&&(a.args.issue||a.args.id)===b.args.issue;
    return a.action==="diary_save_trade"&&b.action===a.action&&a.args.day===b.args.day&&a.args.trade===b.args.trade;
  }
  function finish(owner, item, result, group) {
    return transaction("readwrite", store => {
      const request=store.getAll(range(owner,"pending"));
      request.onsuccess=()=>{
        const record=result.issue||result.trade;
        const next=sorted(request.result).find(op=>op.requestId!==item.requestId&&sameRecord(item,op));
        if(next&&record?.version!=null){
          next.args.version=record.version;
          store.put(next,[owner,"pending",next.requestId]);
        }
        if(group)store.put(item.blob,[owner,"photo",group+":"+item.args.id]);
        if(item.action!=="task_photo"){
          const {action,args,time,order}=item;
          store.put({action,args,time,order,result,at:Date.now()},[owner,"recent",item.requestId]);
          const past=store.getAllKeys(range(owner,"recent"));
          past.onsuccess=()=>past.result.filter(key=>key[2]!==item.requestId)
            .slice(0,Math.max(0,past.result.length-300)).forEach(key=>store.delete(key));
        }
        store.delete([owner,"pending",item.requestId]);
      };
      return request;
    });
  }
  return {get,put,clear,queue,finish,pending:owner=>all(owner,"pending").then(sorted),recent:owner=>all(owner,"recent").then(sorted)};
})();
