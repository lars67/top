Ext.define('top.store.FixLogMsgStore', {
  extend: 'Ext.data.TreeStore',
  alias: 'store.fixlogmsg',
  requires: [
    'top.model.FixLogMsgModel'
  ],
  model: 'top.model.FixLogMsgModel',
  root: {item: 'Message', leaf:false, children:[
    { item: 'Header', leaf:false, children:[]},
    { item: 'Body', leaf:false, children:[]}
  ]}
});
