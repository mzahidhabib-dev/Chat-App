// const Platform = require('./Platform');
// // const StarPlatform = require('./starPlatforms');
// const StarPlatform = require('./StarPlatform');
// const Review = require('./Reviews');
// const User = require('./User');
// const Wallet = require('./Wallet');
// const Payment = require('./payment');

// const Booking = require('./orders');


// Platform <-> StarPlatform
// Platform.hasMany(StarPlatform, { foreignKey: 'platformId', sourceKey: 'id' });
// StarPlatform.belongsTo(Platform, { foreignKey: 'platformId', targetKey: 'id' });

// User <-> StarPlatform
// User.hasMany(StarPlatform, { foreignKey: 'starId', sourceKey: 'id' , as: 'platforms' });
// StarPlatform.belongsTo(User, { foreignKey: 'starId', targetKey: 'id' });

// User <-> Review
// User.hasMany(Review, { foreignKey: 'starId', sourceKey: 'id' });
// Review.belongsTo(User, { foreignKey: 'starId', targetKey: 'id' });

// User <-> Booking
// User.hasMany(Booking, { foreignKey: 'uid', sourceKey: 'id' });
// Booking.belongsTo(User, { foreignKey: 'uid', targetKey: 'id' });

// User.hasMany(Booking, { foreignKey: 'starId', sourceKey: 'id', as: 'starBookings' });
// Booking.belongsTo(User, { foreignKey: 'starId', targetKey: 'id', as: 'star' });


// User.hasMany(Booking, { foreignKey: 'uid', as: 'bookings' });
// Booking.belongsTo(User, { foreignKey: 'uid', as: 'user' });


// User.hasOne(Wallet, {foreignKey: 'starId',as: 'wallet'});
// Wallet.belongsTo(User, {foreignKey: 'starId',as: 'user'});

  
// User.hasMany(Payment, {foreignKey: 'starId',as: 'payments'});
// Payment.belongsTo(User, {foreignKey: 'starId',as: 'user'});
  
// Booking.hasOne(Payment, { foreignKey: 'bookingId', as: 'payment' });
// Payment.belongsTo(Booking, { foreignKey: 'bookingId', as: 'booking' });


// module.exports = {
//     Platform,
//     StarPlatform,
//     Review,
//     User,
//     Booking,
//     Wallet,
//     Payment
// };





// Platform <-> StarPlatform
// Platform.hasMany(StarPlatform, { foreignKey: 'platformId', sourceKey: 'id' });
// StarPlatform.belongsTo(Platform, { foreignKey: 'platformId', targetKey: 'id' });



// Star.hasMany(StarPlatform, { foreignKey: 'userId', sourceKey: 'userId',});
// StarPlatform.belongsTo(Star, { foreignKey: 'userId', targetKey: 'userId', });

// User.hasMany(StarPlatform, { foreignKey: 'userId', sourceKey: 'userId',});
// StarPlatform.belongsTo(User, { foreignKey: 'userId', targetKey: 'userId', });

// User <-> StarPlatform
// User.hasMany(StarPlatform, { foreignKey: 'starId', sourceKey: 'id' });
// StarPlatform.belongsTo(User, { foreignKey: 'starId', targetKey: 'id' });



// User.hasMany(Review, { foreignKey: 'starId', sourceKey: 'userId' });
// Review.belongsTo(User, { foreignKey: 'starId', targetKey: 'userId' });


// User.hasMany(Review, { foreignKey: 'uId', as: 'reviews' });
// Review.belongsTo(User, { foreignKey: 'uId', as: 'user' });

// Star.hasMany(Booking, { foreignKey: 'starId', sourceKey: 'userId' });
// Booking.belongsTo(Star, { foreignKey: 'starId', targetKey: 'userId' });

// User.hasMany(Booking, { foreignKey: 'uid', sourceKey: 'id' });
// Booking.belongsTo(User, { foreignKey: 'uid', targetKey: 'id' });