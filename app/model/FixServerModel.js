Ext.define('top.model.FixServerModel', {
    extend:'Ext.data.Model',
    fields:[
        {name:'active', type:'boolean'},
        {name:'name', type:'string'},
        {name:'senderCompID', type:'string'},
        {name:'targetCompID', type:'string'},
        {name:'fixVersion', type:'string'},
        {name:'url', type:'string'},
        {name:'used', type:'string'}
    ]
})