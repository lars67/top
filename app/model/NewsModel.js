Ext.define('top.model.NewsModel', {
    extend:'Ext.data.Model',
    fields:[
        {name:'provider', type:'string'},
        {name:'country', type:'string'},
        {name:'link', type:'string'},
        {name:'description', type:'string'},
        {name:'date', type:'date', dateFormat:'Y-m-d H:i:s'},
        {name:'readed', type:'boolean'}
     ]
});

