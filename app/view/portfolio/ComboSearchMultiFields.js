
Ext.define('top.view.portfolio.ComboSearchMultiFields', {
  extend: 'Ext.form.field.ComboBox',
  alias: 'widget.combosearchmultifields',

  selectOnFocus: true,
  anyMatch: true,
  queryMode: 'local',
  typeAhead: true,
  typeAheadDelay: 100,

  initComponent: function() {
    var me = this;

    Ext.applyIf(me, {
      searchFields: [

      ]
    });

    me.callParent(arguments);
  },

  doLocalQuery: function(queryPlan) {
    /**
     * Overridden to prefer searchFields array over displayFields for search vector.
     * Searches all store fields in searchFields for matching data. If searchFields is NULL then use displayField
     *
     * This function requires the Ext.util.Filter to be overridden to support property as an array
     * @protected
     */

    var me = this,
        displayField = me.displayField,
        searchFields = (me.searchFields === undefined ? [me.displayField] : me.searchFields),
        queryString = queryPlan.query.toLowerCase();

    // Create our filter when first needed
    /*if (!me.queryFilter) {
      // Create the filter that we will use during typing to filter the Store
     me.queryFilter = new Ext.util.Filter({
        id: me.id + '-query-filter',
        //anyMatch: me.anyMatch,
        //caseSensitive: me.caseSensitive,
        root: 'data',
        filterFn: function(item) {
          var rez = searchFields.some(function(fld){
            return item.data[fld].toLowerCase().indexOf(queryString) >= 0
          })
          return rez;
        }
      });
      me.store.addFilter([me.queryFilter], false);
    }*/

    // Querying by a string...
    if (queryString || !queryPlan.forceAll) {
      //me.queryFilter.disabled = false;
     // me.queryFilter.setValue( queryString);
      me.store.clearFilter(true)
      me.store.filterBy(function(item) {
        var rez = searchFields.some(function(fld){
          return item.data[fld].toLowerCase().indexOf(queryString) >= 0
        })
        return rez;
      });
    }

    // If forceAll being used, or no query string, disable the filter
    else {
      //me.queryFilter.disabled = true;
      me.store.clearFilter()

    }


    // Filter the Store according to the updated filter
    //me.store.filter();

    // Expand after adjusting the filter unless there are no matches
    if (me.store.getCount()) {
      me.expand();
    } else {
      me.collapse();
    }

    me.afterQuery(queryPlan);
  }

});