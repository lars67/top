Ext.define('top.view.main.StatusBar', {
    extend: 'Ext.toolbar.Toolbar',
    //alternateClassName: 'top.StatusBar',
    alias: 'widget.topstatusbar',
    requires: ['Ext.toolbar.TextItem'],
    /**
     * @cfg {String} cls
     * The base class applied to the containing element for this component on render.
     */
    cls : 'x-statusbar',
    style: 'zIndex: 100000',
    /**
     * @cfg {String} busyIconCls
     * The default {@link #iconCls} applied when calling {@link #showBusy}.
     * It can be overridden at any time by passing the `iconCls` argument into {@link #showBusy}.
     */
    busyIconCls : 'x-status-busy',
    /**
     * @cfg {String} busyText
     * The default {@link #text} applied when calling {@link #showBusy}.
     * It can be overridden at any time by passing the `text` argument into {@link #showBusy}.
     */
    busyText : 'Loading...',
    /**
     * @cfg {Number} autoClear
     * The number of milliseconds to wait after setting the status via
     * {@link #setStatus} before automatically clearing the status text and icon.
     * Note that this only applies when passing the `clear` argument to {@link #setStatus}
     * since that is the only way to defer clearing the status.  This can
     * be overridden by specifying a different `wait` value in {@link #setStatus}.
     * Calls to {@link #clearStatus} always clear the status bar immediately and ignore this value.
     */
    autoClear : 5000,

    /**
     * @cfg {String} emptyText
     * The text string to use if no text has been set. If there are no other items in
     * the toolbar using an empty string (`''`) for this value would end up in the toolbar
     * height collapsing since the empty string will not maintain the toolbar height.
     * Use `''` if the toolbar should collapse in height vertically when no text is
     * specified and there are no other items in the toolbar.
     */
    emptyText : '&#160;',

    // private
    activeThreadId : 0,
    screensOffset :5 , //10
    screensStart :3,
    // private
    initComponent : function(){
        this.callParent(arguments);
        this.currIconCls = this.iconCls || this.defaultIconCls;
        this.statusEl = Ext.create('Ext.toolbar.TextItem', {
            cls: 'x-status-text ' + (this.currIconCls || ''),
            text: this.text || this.defaultText || ''
        });
        this.balanceEl = Ext.create('Ext.toolbar.TextItem', {
            cls: 'x-status-text',
            text:  ''
        });
        this.busyText = STRINGS.get('loading');
        this.workspaceEl = Ext.create('Ext.button.Button');
        this.add(STRINGS.get('workspace')+':');
        this.add(this.workspaceEl);
        this.add(STRINGS.get('screens')+':');
        this.add('|');
        this.addBtn = Ext.create('Ext.button.Button',
            {
                text:null, iconCls:'icon_add', scale: 'small', id:'addNewScreenBtn', tooltip:STRINGS.get('addNewScreen')
            });
        this.add(this.addBtn);
        this.cls += ' x-status-right';
        this.add('->');
        this.add('|');
        //this.add(STRINGS.get('balance'));
        //this.add(this.balanceEl);
       // this.add('|');
       // this.add(this.statusEl);
       // this.add('|');
        var clock = Ext.create('Ext.toolbar.TextItem', {text: Ext.Date.format(new Date(), 'g:i:s A')})
        this.add(clock);
        Ext.TaskManager.start({
            run: function(){
                //Ext.fly(clock.getEl()).update(Ext.Date.format(new Date(), 'g:i:s A'));
            },
            interval: 1000
        });
    },

    addTab:function(tab){

        this.insert(this.items.length-this.screensOffset,tab);
    },

    removeTab:function(tab){
        this.remove(tab);
    },

    removeTabs:function(){
        var n =this.items.length-this.screensOffset;
        console.log('removeTabs '+n);
        if (n>this.screensStart){
            for (var j=n-1;j>=this.screensStart;j--){
                var tab =this.getComponent(j);
                this.remove(tab);
            }
        }
    },

    clickTab:function(index){
        this.items.getAt(index).pressed=false;
        this.items.getAt(index).getEl().dom.click();
    },

    setWorkspace:function(ws){
        this.workspaceEl.setText(' <b>'+ws+'</b>');
    },

    setWorkspaceMenu: function(menu){
        this.workspaceEl.setMenu(menu);
    },

    setBalance : function(v) {
        var me = this;
        this.balanceEl.setText('<b>'+Ext.util.Format.number(v,'0,0.00')+'</b>');
    },

    setStatus : function(o) {
        var me = this;
        o = o || {};
        Ext.suspendLayouts();
        if (Ext.isString(o)) {
            o = {text:o};
        }
        if (o.text !== undefined) {
            me.setText(o.text);
        }
        if (o.iconCls !== undefined) {
            me.setIcon(o.iconCls);
        }

        if (o.clear) {
            var c = o.clear,
                wait = me.autoClear,
                defaults = {useDefaults: true, anim: true};

            if (Ext.isObject(c)) {
                c = Ext.applyIf(c, defaults);
                if (c.wait) {
                    wait = c.wait;
                }
            } else if (Ext.isNumber(c)) {
                wait = c;
                c = defaults;
            } else if (Ext.isBoolean(c)) {
                c = defaults;
            }

            c.threadId = this.activeThreadId;
            Ext.defer(me.clearStatus, wait, me, [c]);
        }
        Ext.resumeLayouts(true);
        return me;
    },

    clearStatus : function(o) {
        o = o || {};

        var me = this,
            statusEl = me.statusEl;

        if (o.threadId && o.threadId !== me.activeThreadId) {
            // this means the current call was made internally, but a newer
            // thread has set a message since this call was deferred.  Since
            // we don't want to overwrite a newer message just ignore.
            return me;
        }

        var text = o.useDefaults ? me.defaultText : me.emptyText,
            iconCls = o.useDefaults ? (me.defaultIconCls ? me.defaultIconCls : '') : '';

        if (o.anim) {
            // animate the statusEl Ext.Element
            statusEl.el.puff({
                remove: false,
                useDisplay: true,
                callback: function() {
                    statusEl.el.show();
                    me.setStatus({
                        text: text,
                        iconCls: iconCls
                    });
                }
            });
        } else {
            me.setStatus({
                text: text,
                iconCls: iconCls
            });
        }
        return me;
    },

    setText : function(text) {
        var me = this;
        me.activeThreadId++;
        me.text = text || '';
        if (me.rendered) {
            me.statusEl.setText(me.text);
        }
        return me;
    },

    getText : function(){
        return this.text;
    },

    setIcon : function(cls) {
        var me = this;

        me.activeThreadId++;
        cls = cls || '';

        if (me.rendered) {
            if (me.currIconCls) {
                me.statusEl.removeCls(me.currIconCls);
                me.currIconCls = null;
            }
            if (cls.length > 0) {
                me.statusEl.addCls(cls);
                me.currIconCls = cls;
            }
        } else {
            me.currIconCls = cls;
        }
        return me;
    },

    showBusy : function(o){
        if (Ext.isString(o)) {
            o = { text: o };
        }
        o = Ext.applyIf(o || {}, {
            text: this.busyText,
            iconCls: this.busyIconCls
        });
        return this.setStatus(o);
    }
});