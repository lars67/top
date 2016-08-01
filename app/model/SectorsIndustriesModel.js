/**
 * Created by Victor on 13.06.2015.
 */
Ext.define('top.model.SectorsIndustriesModel', {
    extend: 'Ext.data.Model',
    fields: [
        {name: 'text', type: 'string'},
        {name: 'industryId', type: 'string'},
        {name: 'leaf', type: 'boolean'}
    ]
});