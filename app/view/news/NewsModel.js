Ext.define('top.view.news.NewsModel', {
    extend: 'Ext.app.ViewModel',
    alias: 'viewmodel.news',
    requires: [
        'Ext.data.StoreManager',
        'top.model.NewsModel',
        'top.tools.Util'
    ],

stores: {
    storeNews:{
        model: 'top.model.NewsModel',
            pageSize:5000,
            sortOnLoad:true,
            sorters:{ property:'date', direction:'DESC' }
    },
    storeSymbolNews:{
        model: 'top.model.NewsModel',
            pageSize:5000,
            sortOnLoad:true,
            sorters:{ property:'date', direction:'DESC' }
    }
},

    data: {
        /* This object holds the arbitrary data that populates the ViewModel and is then available for binding. */
    }
});