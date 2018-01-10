Ext.define('top.view.portfolio.portfolioCharts', {
    extend: 'top.view.portfolio.portfolioBaseChart',
    alias: 'widget.portfoliocharts',
    requires: ['top.service.IEXCompanyService'],
    mixins: {
        basewindow: 'top.mixins.BaseWindow'
    },

    getWinConfig: function (par) {
        var parentGetWinConfig = top.view.portfolio.portfolioBaseChart.prototype.getWinConfig;
        var obj = parentGetWinConfig.call(this, par);
        obj.title = 'Portfolio Charts';
        return obj;
    },

    getSnapshot: function () {
        var cfg = {
            portfolio_id: this.portfolio_id,
            record: this.record,
            chartType: this.chartType,
            isDynamic: this.isDynamic
        }
        Ext.apply(cfg, {config: {type: this.$className}});
        return cfg;
    },


    showToolbar: true,
    canChangeChartType: true,
    canAddTabs: true,
    isWindowed: true,


    initComponent: function () {
        var me = this;
        this.mixins.basewindow.setWinConfig({
            title: 'Portfolio Charts',
            iconCls: 'icon-intraday-chart',
            width: 650,
            height: 550,
            animCollapse: false,
            border: false,
            layout: 'fit',
            layoutable: true,
            isWindowed: true,
            showLoading: this.showLoading,//this.record != null,
            needSnapshot: true
        });
        me.showPorfolioSelector = false;

        me.helper = Ext.create('top.view.portfolio.helper', {});
        me.chartContainerName = 'portfolio-charts-' + Ext.id();
        var rnd = Ext.id();
        me.containerName = 'pfCharts_' + rnd;
        me.topbarName = 'pfCharts_bar_' + rnd;
        me.dataName = STRINGS.get('portfolioCharts');
        me.widgetName = 'portfoliocharts';
        Ext.apply(me, me.helper.perfomance);
        this.callParent(arguments);

        var tbar = this.getDockedComponent(this.topbarName)
        tbar.insert(0, {
            xtype: 'segmentedbutton',
            allowMultiple: false,
            items: [
                {
                    text: STRINGS.get('Perfomance'),
                    pressed: true
                },
                {
                    text: STRINGS.get('Exposure')
                },
                {
                    text: STRINGS.get('Holdings')
                },
                {
                    text: STRINGS.get('Region')
                }/*,
                {
                    text: STRINGS.get('Sector')
                }*/
            ],
            listeners: {
                toggle: function (container, button, pressed) {
                    if (pressed) {
                        if (this.docked) {
                            this.removeDocked(this.docked, true);
                            this.docked = null;
                        }
                        if (!this.currentBtnTab || (this.currentBtnTab && this.currentBtnTab.getText() == STRINGS.get('Perfomance')) ||
                            button.getText() == STRINGS.get('Perfomance')) {
                            if (button.getText() != STRINGS.get('Perfomance')) {
                                delete me.requestData;
                            }
                            this.needSetChartData = true;
                        }
                        this.currentBtnTab = button;
                        this.setTab(button.getText());
                    }
                }.bind(me)
            }
        })

        if (!me.isWindowed) {
            me.setChartData();
        }


    },

    saveTab: function (n) {
        var me = this;
        switch (n) {
            case STRINGS.get('Perfomance'):
                break;
            case STRINGS.get('Exposure'):
                me.helper.chartType = me.chartType;
                break;
        }
    },

    setTab: function (n) {
        var me = this;
        me.lastTabName = n;
        if (this.isWindowed && me.rgroup) {
            me.rgroup.setVisible(n != STRINGS.get('Perfomance'));
        }
        switch (n) {
            case STRINGS.get('Perfomance'):
                Ext.apply(me, me.helper.perfomance);
                break;
            case STRINGS.get('Exposure'):
                Ext.apply(me, me.helper.currencyExposure);
                break;
            case STRINGS.get('Holdings'):
                Ext.apply(me, me.helper.currencyExposureLargestHoldings);
                break;
            case STRINGS.get('Region'):
                Ext.apply(me, me.helper.applyRegion(me));
                me.bbarObj.items.forEach(function (i) {
                    i.handler = me.levelHandler.bind(me)
                    i.scope = me;
                })
                me.docked = me.addDocked(me.bbarObj)[0];
                break;
            case STRINGS.get('Sector'):
                Ext.apply(me, me.helper.applySector());
                me.bbarObj.items.forEach(function (i) {
                    i.handler = me.levelHandler.bind(me)
                    i.scope = me;
                })
                me.docked = me.addDocked(me.bbarObj)[0];
                break;

        }
        if (me.needSetChartData) {
            me.setChartData();
            me.needSetChartData = false;
            //if (this.currentBtnTab && this.currentBtnTab.getText() == STRINGS.get('Perfomance')) {
            //  me.chartData = me.prepareData(me.data);
            //  me.createChart(true);
            // }
        } else {
            me.prepareData(me.data).then(function (data) {
                    me.chartData = data;
                    me.createChart(true);
                }
            )

        }


    }


});