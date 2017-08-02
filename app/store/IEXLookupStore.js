Ext.define('top.store.IEXLookupStore', {
    extend: 'Ext.data.Store',
    alias: 'store.iexlookup',
    requires: [],
    fields: ["symbol", "name", "date", "isEnabled", "exch", "country", "group", "security", "server", "fix", "clr"],
    useGroups: false,
    useFixServer: true,
    listeners: {},
    data:[]
});

