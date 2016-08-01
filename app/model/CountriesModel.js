/**
 * Created by Victor on 02.10.2015.
 */
Ext.define('top.model.CountriesModel', {
    extend:'Ext.data.Model',
    fields:[
        {name:'countryName', type:'string'},
        {name:'region', type:'string'},
        {name:'countryCode', type:'string'}
    ]
});