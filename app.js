let webstore = new Vue({ // The Vue instance
    el: '#app',
    data: {
        showLessons: true,
        lessons: lessons,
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
            if (lesson.spaces > 0) {
                this.cart.push(lesson.id);
                lesson.spaces--;
            }
        },
        toggleCart: function() {
            this.showLessons = !this.showLessons;
        },
        removeFromCart: function(index) {
            let lesson = this.lessons.find(lesson => lesson.id === this.cart[index]);
            if (lesson) {
                this.cart.splice(index, 1);
                lesson.spaces++;
            }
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
        canCheckout: function() {
            return this.cartItemCount > 0 &&
                /^[A-Za-z]+$/.test(this.order.firstName) &&
                /^[A-Za-z]+$/.test(this.order.lastName) &&
                /^[0-9]+$/.test(this.order.phone);
        }
    }
});