Ext.define('top.components.SymbolLookupCombobox', {
    extend: 'Ext.form.field.ComboBox',
    alias: 'widget.symbollookup',
    constructor: function(cfg)
    {
        Ext.apply(this, cfg || {});
        this.callParent(arguments);
    },

    doLocalQuery: function(queryPlan) { //from extjs 6.02
        var me = this,
            queryString = queryPlan.query,
            store = me.getStore(),
            filter = me.queryFilter;
        me.queryFilter = null;
        // Must set changingFilters flag for this.checkValueOnChange.
        // the suppressEvents flag does not affect the filterchange event
        me.changingFilters = true;
        if (filter) {
            store.removeFilter(filter, true);
        }
        // Querying by a string...
        if (queryString) {
            filter = me.queryFilter = new Ext.util.Filter({
                filterFn: function (record) {
                    var v = queryString.toLowerCase();
                    return record.get('symbol').toLowerCase().indexOf(v) === 0 || record.get('name').toLowerCase().indexOf(v) === 0
                }
            });
            store.addFilter(filter, true);
        }
        me.changingFilters = false;
        // Expand after adjusting the filter if there are records or if emptyText is configured.
        if (me.store.getCount() || me.getPicker().emptyText) {
            // The filter changing was done with events suppressed, so
            // refresh the picker DOM while hidden and it will layout on show.
            me.getPicker().refresh();
            me.expand();
        } else {
            me.collapse();
        }
        me.afterQuery(queryPlan);

    }
});