const mongoose = require('mongoose');

const postSchema = new mongoose.Schema({
    title: { type: String, required: true },
    content: { type: String, required: true },
    author: { type: String, required: true }
}, { timestamps: true });

/**
 * Compiles and returns the Post model bound to a SPECIFIC tenant's database connection.
 * @param {mongoose.Connection} tenantConnection 
 */
module.exports = (tenantConnection) => {
    // We check if the model is already compiled on this connection to prevent 'OverwriteModelError'
    return tenantConnection.models.Post || tenantConnection.model('Post', postSchema);
};