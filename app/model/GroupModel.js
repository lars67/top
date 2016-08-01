Ext.define('top.model.GroupModel', {
    extend:'Ext.data.Model',
    fields:[
        {name:'FullName', type:'string'},
        {name:'Name', type:'string'},
        {name:'Provider', type:'string'},
        {name:'CountryCode', type:'string'},
        {name:'CountryName', type:'string'},
        {name:'id', type:'string'}
    ]
});
