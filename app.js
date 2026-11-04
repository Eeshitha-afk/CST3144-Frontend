let webstore = new Vue({ // The Vue instance
    el: '#app',
    data: {
        showLessons: true,
        lessons: lessons,
        searchText: '',
        cart: [], // Store one lesson ID for each space added to the cart
        order: {
            firstName: '',
            lastName: '',
            phone: '',
            address: '',
            city: '',
            zip: '',
            state: '',
            method: 'Home',
            gift: 'Do not send as a gift',
            sendGift: 'Send as a gift',
            dontSendGift: 'Do not send as a gift'
        },
        states: {
            AL: 'Alabama',
            AZ: 'Arizona',
            CA: 'California',
            NV: 'Nevada'
        }
    },
    methods: {
        addToCart: function(lesson) {
            if (this.canAddToCart(lesson)) {
                this.cart.push(lesson.id);
            }
        },
        canAddToCart: function(lesson) {
            return lesson.spaces > this.cartCount(lesson.id);
        },
        cartCount: function(id) {
            let count = 0;
            for (let i = 0; i < this.cart.length; i++) {
                if (this.cart[i] === id) {
                    count++;
                }
            }
            return count;
        },
        toggleCart: function() {
            this.showLessons = !this.showLessons;
        },
        removeFromCart: function(index) {
            this.cart.splice(index, 1);
        },
        submitForm: function() {
            if (this.canCheckout) {
                // Temporary confirmation until the backend is connected
                alert('Order submitted!');
            }
        }
    },
    computed: {
        cartItemCount: function() {
            return this.cart.length;
        },
        cartLessons: function() {
            return this.cart.map(id => this.lessons.find(lesson => lesson.id === id));
        },
        sortedLessons: function() {
            // Compare lesson prices, from lowest to highest
            function compare(a, b) {
                if (a.price > b.price) return 1;
                if (a.price < b.price) return -1;
                return 0;
            }
            // Sort a copy so the original lesson list keeps its order
            return this.lessons.slice().sort(compare);
        },
        filteredLessons: function() {
            let search = this.searchText.trim().toLowerCase();
            return this.sortedLessons.filter(lesson => {
                let subject = lesson.subject.trim().toLowerCase();
                return subject.includes(search); // Look for partial match
            });
        },
        canCheckout: function() {
            return this.cartItemCount > 0 &&
                /^[A-Za-z]+$/.test(this.order.firstName) &&
                /^[A-Za-z]+$/.test(this.order.lastName) &&
                /^[0-9]+$/.test(this.order.phone);
        }
    }
});