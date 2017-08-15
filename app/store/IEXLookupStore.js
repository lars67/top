Ext.define('top.store.IEXLookupStore', {
    extend: 'Ext.data.Store',
    alias: 'store.iexlookup',
    requires: [],
    fields: ["symbol", "name", "date", "isEnabled", "exch", "country", "group", "security", "server", "fix", "clr", "groupHide"],
    useGroups: false,
    useFixServer: true,
    sortOnLoad: false,
    listeners: {},
    data:[],
    autoSort: false,


});

