Ext.define('top.utils.SymbolRowData', {

  constructor : function(data){
    this.callParent(arguments);
    var me = this;
    if (data.record) {
      me.Symbol = data.record.Symbol;
      //me.symbolSource = record.data.src;
    }
  },
});