Ext.define('top.model.YahooLookupModel', {
    extend: 'Ext.data.Model',
    fields: [
        {name: 'symbol', type: 'string'},
        {name: 'displaySymbol', type: 'string'},
        {name: 'name',  type: 'string'},
        {name: 'exch', type: 'string'},
        {name: 'type', type: 'string'},
        {name: 'exchDisp', type: 'string'},
        {name: 'typeDisp', type: 'string'},
        {name: 'group', type: 'string'},
        {name: 'country', type: 'string'},
        {name: 'src', type: 'string'},
        {name: 'yahoo', type: 'boolean'}//iex ''-yahoo

    ]
});
